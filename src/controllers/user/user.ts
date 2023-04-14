import { Request, Response } from 'express';

import supabase from '@src/utils/supabase';
import { getUserData } from '@src/utils/helpers/auth';

export const getUser = async (req: Request, res: Response) => {
  try {
    const { userCheckData, userCheckError } = await getUserData(req);

    if (userCheckError) {
      return res
        .status(401)
        .json({ message: 'You are not authorized to access this resource' });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('*, integrations(*)')
      .eq('email', userCheckData?.user?.email);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const getUserRevisions = async (req: Request, res: Response) => {
  try {
    const { userCheckData, userCheckError } = await getUserData(req);

    console.log('🚀 ~ file: user.ts ~ line 12 ~ getUser ~ data', {
      emal: userCheckData?.user?.email,
    });

    if (userCheckError) {
      return res
        .status(401)
        .json({ message: 'You are not authorized to access this resource' });
    }

    const { data: userData, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', userCheckData?.user?.email);

    if (!userData || error || userData.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = userData[0];

    const { data: revisions, error: revisionsError } = await supabase
      .from('revisions')
      .select(
        `
        *,
        files (name, file_updated_at, type)
      `
      )
      .eq('owner', user.id);

    if (!revisions) {
      return res.status(404).json({
        message: 'Revisions not found',
      });
    }

    res.json(revisions);
  } catch (err: any) {
    res.status(500).json({
      message: err.message,
    });
  }
};

export const getUserCommits = async (req: Request, res: Response) => {
  try {
    const email = decodeURIComponent(req.params.file_id);

    return res.status(404).json({ message: 'Commits tree' });
    // res.json(user.revisions);
  } catch (err: any) {
    res.status(500).json({
      message: err.message,
    });
  }
};

export const createUserWaitlist = async (req: Request, res: Response) => {
  try {
    if (
      !req.body.email ||
      !req.body.full_name ||
      !req.body.company_name ||
      !req.body.company_size ||
      !req.body.company_website ||
      !req.body.phone_number
    ) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const { data, error } = await supabase.from('waitlist').insert([
      {
        email: req.body.email,
        full_name: req.body.full_name,
        company_name: req.body.company_name,
        company_size: req.body.company_size,
        company_website: req.body.company_website,
        phone_number: req.body.phone_number,
      },
    ]);

    if (error) {
      return res.status(400).json({ message: error.message });
    }

    res.status(201).json({ message: 'User added to waitlist' });
  } catch (err: any) {
    res.status(400).json({ message: err.message });
  }
};
