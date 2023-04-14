import supabase from '@src/utils/supabase';
import { Request, Response } from 'express';

export const signin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: true,
        message: 'Missing required fields',
      });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return res.status(400).json({
        error: true,
        message: error.message,
      });
    }

    res.status(200).json({
      error: false,
      message: 'User logged in',
      data: data,
    });
  } catch {
    res.status(400).json({
      error: true,
      message: 'Error logging in',
    });
  }
};
