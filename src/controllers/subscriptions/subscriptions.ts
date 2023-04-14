import { stripe } from '@src/config/stripe';
import { addNewCustomer } from '@src/utils/helpers/subscriptions';
import supabase from '@src/utils/supabase';
import { Request, Response } from 'express';
import Stripe from 'stripe';

export const CreateSubscription = async function (req: Request, res: Response) {
  try {
    if (req.method != 'POST') return res.status(400);
    const { paymentMethod, subscriptionPlan } = req.body;

    const user = req.user;

    const { data: userData, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', user);

    if (!userData || error || userData.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentUser = userData[0];

    let stripeCustomerId;
    if (!currentUser.stripe_customer_id) {
      // Create a customer
      const stripeCustomer = await addNewCustomer(
        currentUser.email,
        currentUser.full_name,
        paymentMethod,
        { default_payment_method: paymentMethod }
      );

      stripeCustomerId = stripeCustomer.id;

      await supabase
        .from('users')
        .update({
          stripe_customer_id: stripeCustomer.id,
        })
        .eq('email', user);
    } else {
      stripeCustomerId = currentUser.stripe_customer_id;
    }

    const product: Stripe.Product = await stripe.products.retrieve(
      subscriptionPlan
    );

    const subscriptionPlanPrice = (await stripe.prices.retrieve(
      product.default_price as string
    )) as Stripe.Price;

    // Create a subscription
    const subscription = await stripe.subscriptions.create({
      customer: stripeCustomerId,
      items: [
        {
          price_data: {
            currency: subscriptionPlanPrice.currency,
            product: product.id,
            unit_amount: subscriptionPlanPrice.unit_amount!,
            recurring: {
              interval: subscriptionPlanPrice.recurring?.interval!,
            },
          },
        },
      ],

      payment_settings: {
        payment_method_types: ['card'],
        save_default_payment_method: 'on_subscription',
      },
      expand: ['latest_invoice.payment_intent'],
    });

    await supabase
      .from('users')
      .update({
        stripe_subscription_id: subscription.id,
      })
      .eq('email', user);
    // Send back the client secret for payment
    const invoice = subscription.latest_invoice as Stripe.Invoice;
    const paymentIntent = invoice.payment_intent as Stripe.PaymentIntent;
    res.json({
      message: 'Subscription successfully initiated',
      clientSecret: paymentIntent.client_secret,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getAllSubscriptions = async function (
  req: Request,
  res: Response
) {
  try {
    const products: any = await stripe.products.list({
      expand: ['data.default_price'],
    });

    res.status(200).json({
      message: 'Subscription Plans fetched Successfully ',
      subscriptions: products.data,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getCurrentUserSubscription = async function (
  req: Request,
  res: Response
) {
  try {
    const user = req.user;

    const { data: userData, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', user);

    if (!userData || error || userData.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentUser = userData[0];

    if (currentUser.stripe_subscription_id) {
      const subscription: any = await stripe.subscriptions.retrieve(
        currentUser.stripe_subscription_id
      );
      return res.status(200).json({
        message: 'Current User Subscription Fetched Successfully',
        subscription: subscription.plan.product,
      });
    }
    res.status(200).json({
      message: 'Current User Subscription Fetched Successfully',
      subscription: '',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};
