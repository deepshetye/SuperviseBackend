import { Request } from 'express';
import supabase from '../supabase';

export const getUserData = async (
  req: Request
): Promise<{ userCheckData: any; userCheckError: any }> => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  const { data: userCheckData, error: userCheckError } =
    await supabase.auth.getUser(token);

  console.log('🚀 ~ file: user.ts ~ line 12 ~ getUser ~ data', {
    emal: userCheckData?.user?.email,
  });

  return {
    userCheckData,
    userCheckError,
  };
};
