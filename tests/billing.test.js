import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {PRICES,hasOpenSubscription,launchDate,addMonths,freeUntil,planFor,entitlement} from "../lib/billing.js";
import {stripeConfig,checkoutParams,verifyWebhook,subscriptionRow,cancelBeforeDeletion} from "../lib/stripe.js";

const launch=new Date("2027-03-01T00:00:00Z"),early="2027-01-10T00:00:00Z",late="2027-04-01T00:00:00Z";
const env={MELIOR_BILLING_ENABLED:"true",MELIOR_BILLING_LAUNCH_DATE:"2027-03-01",STRIPE_SECRET_KEY:"sk",STRIPE_WEBHOOK_SECRET:"wh",STRIPE_PRICE_BETA:"pb",STRIPE_PRICE_REGULAR:"pr"};

test("billing is off unless switched on with a valid date and every key",()=>{
 assert.equal(launchDate({}),null);
 assert.equal(launchDate({...env,MELIOR_BILLING_ENABLED:""}),null);
 assert.equal(launchDate({...env,MELIOR_BILLING_LAUNCH_DATE:"2027-02-30"}),null);
 assert.equal(stripeConfig({...env,STRIPE_PRICE_BETA:""}),null);
 assert.ok(stripeConfig(env));
 assert.equal(entitlement({createdAt:early,launch:null}).canWrite,true);
});
test("free months count from sign-up and nobody is charged before the beta ends",()=>{
 assert.equal(addMonths("2026-08-31T00:00:00Z",6).toISOString().slice(0,10),"2027-02-28");
 assert.equal(freeUntil(early,launch).toISOString().slice(0,10),"2027-07-10");
 assert.equal(freeUntil("2026-06-01T00:00:00Z",launch).getTime(),launch.getTime());
 assert.equal(freeUntil(late,launch),null);
});
test("the beta price lasts while subscribed, and a lapsed account keeps its data",()=>{
 assert.equal(planFor({createdAt:early,launch}),"beta");
 assert.equal(planFor({createdAt:late,launch}),"regular");
 assert.equal(planFor({createdAt:early,launch,subscription:{plan:"beta",status:"canceled"}}),"regular");
 const lapsed=entitlement({createdAt:late,launch,now:new Date("2027-05-01")});
 assert.deepEqual([lapsed.canWrite,lapsed.canRead,lapsed.canExport],[false,true,true]);
 assert.equal(entitlement({createdAt:late,launch,now:new Date("2027-05-01"),subscription:{status:"past_due"}}).canWrite,true);
});
test("checkout keeps pending free months as a trial and picks the price on the server",()=>{
 const config=stripeConfig(env),now=new Date("2027-03-02T00:00:00Z"),base={config,origin:"https://melior.live",now};
 const beta=checkoutParams({...base,user:{id:"u",email:"a@b.co",created_at:early}});
 assert.equal(beta["line_items[0][price]"],"pb");
 assert.equal(Number(beta["subscription_data[trial_end]"]),Date.parse("2027-07-10T00:00:00Z")/1000);
 const regular=checkoutParams({...base,user:{id:"u",email:"a@b.co",created_at:late}});
 assert.equal(regular["line_items[0][price]"],"pr");assert.equal(regular["subscription_data[trial_end]"],undefined);
});
test("webhooks need a fresh, valid signature",()=>{
 const sig=createHmac("sha256","wh").update("1000.{}").digest("hex");
 assert.equal(verifyWebhook("{}","t=1000,v1="+sig,"wh",1010),true);
 assert.equal(verifyWebhook("{ }","t=1000,v1="+sig,"wh",1010),false);
 assert.equal(verifyWebhook("{}","t=1000,v1="+sig,"wh",2000),false);
 assert.equal(verifyWebhook("{}","",  "wh",1010),false);
});
test("a canceled subscription grants no extra time and foreign ones are ignored",()=>{
 const sub={id:"sub_1",status:"canceled",ended_at:1000,customer:"cus_1",metadata:{user_id:"11111111-1111-1111-1111-111111111111",plan:"beta"},items:{data:[{current_period_end:9999999999}]}};
 assert.equal(subscriptionRow(sub).current_period_end,new Date(1000000).toISOString());
 assert.equal(subscriptionRow({...sub,metadata:{}}),null);
});
test("account deletion does not touch billing while Stripe is not configured",async()=>{
 await cancelBeforeDeletion({from(){throw Error("queried")}},"u",{});
});
test("one subscription covers web and iPhone, so nobody is sold a second one",()=>{
 assert.deepEqual(PRICES,{stripe:{beta:7900,regular:9900},apple:{beta:9900,regular:12900}});
 for(const provider of ["stripe","apple"]){
  const subscription={provider,status:"active"};
  assert.equal(entitlement({createdAt:late,launch,subscription,now:new Date("2027-05-01")}).provider,provider);
  assert.equal(hasOpenSubscription(subscription),true);
 }
});
