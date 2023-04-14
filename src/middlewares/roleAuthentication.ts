import supabase from '@src/utils/supabase';
import { Request, Response, NextFunction } from 'express';

const authRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    const { data, error } = await supabase.auth.getUser(token);

    console.log(
      '🚀 ~ file: roleAuthentication.ts ~ line 12 ~ authRole ~ data',
      data,
      error
    );

    if (error) {
      return res.status(401).json({
        message: 'You are not authorized to access this resource',
      });
    }

    req.user = data.user.email;
    next();
  } catch (error: any) {
    return res.status(500).json({
      message: error.message || 'Something went wrong, please try again',
    });
  }
};

export default authRole;
