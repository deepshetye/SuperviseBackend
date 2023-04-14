import { stripe } from '@src/config/stripe';

export const addNewCustomer = async (
  email: string,
  name: string,
  paymentMethod: any,
  invoiceSettings: any
) => {
  const customer = await stripe.customers.create({
    email,
    name,
    payment_method: paymentMethod,
    invoice_settings: invoiceSettings,
  });
  return customer;
};

export const getCustomerByID = async (id: string) => {
  const customer = await stripe.customers.retrieve(id);
  return customer;
};
