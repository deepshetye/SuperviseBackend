import supabase from '@src/utils/supabase';
import { Request, Response } from 'express';

export const signup = async (req: Request, res: Response) => {
  try {
    const {
      email,
      password,
      full_name,
      company_name,
      company_size,
      phone_number,
      company_website,
    } = req.body;

    if (
      !email ||
      !password ||
      !full_name ||
      !company_name ||
      !company_size ||
      !phone_number ||
      !company_website
    ) {
      return res.status(400).json({
        error: true,
        message: 'Missing required fields',
      });
    }

    const { data: userCheck, error: userCheckError } = await supabase
      .from('users')
      .select('email')
      .eq('email', email);

    const { data: superbaseData, error: superbaseError } =
      await supabase.auth.signUp({
        email,
        password,
      });

    if (
      userCheck &&
      userCheck.length > 0 &&
      superbaseData.user?.identities?.length === 0
    ) {
      return res.status(400).json({
        error: true,
        message: 'User already exists',
      });
    }

    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert([
        {
          email: email,
          full_name: full_name,
          company_name: company_name,
          company_size: company_size,
          company_website: company_website,
          phone_number: phone_number,
        },
      ]);

    return res.status(200).json({
      error: false,
      message: 'Successfully Signed Up',
      data: {
        authData: superbaseData,
        userData: userData,
      },
    });
  } catch (error: any) {
    return res.status(500).json({
      error: true,
      message: error.message,
    });
  }
};
