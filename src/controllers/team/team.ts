import { getUserData } from '@src/utils/helpers/auth';
import supabase from '@src/utils/supabase';
import { Request, Response } from 'express';

export const getTeam = async (req: Request, res: Response) => {
  try {
    const { userCheckData, userCheckError } = await getUserData(req);
    if (userCheckError) {
      return res
        .status(401)
        .json({ message: 'You are not authorized to access this resource' });
    }
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('email', userCheckData?.user?.email);

    if (!userData || userError || userData.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    const { data, error } = await supabase
      .from('teams')
      .select('*, team_members(*, users(*))')
      .eq('team_members.user_id', userData[0].id);
    
    res.send(data)
  } catch (err: any) {
    res.status(500).json({ message: err?.message  });
  }
}

export const getTeamMember = async (req: Request, res: Response) => {
  try{
    const { userCheckData, userCheckError } = await getUserData(req);
    if (userCheckError) {
      return res
        .status(401)
        .json({ message: 'You are not authorized to access this resource' });
    }
    const id = decodeURIComponent(req.params.id);
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('full_name')
      .eq('id', id);

    if (!userData || userError || userData.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.send(userData[0])

  } catch (err: any) {
    res.status(500).json({ message: err?.message  });
  }
}

export const getTeamMemberRevisions = async (req: Request, res: Response) => {
  try{
    const { userCheckData, userCheckError } = await getUserData(req);
    if (userCheckError) {
      return res
        .status(401)
        .json({ message: 'You are not authorized to access this resource' });
    }
    const id = decodeURIComponent(req.params.id);
    const { data: revisions, error: revisionsError } = await supabase
      .from('revisions')
      .select(
        `
        files (id, name, file_updated_at, type)
      `
      )
      .eq('owner', id);

    if (!revisions) {
      return res.status(404).json({
        message: 'Revisions not found',
      });
    }
    res.send(revisions)
  } catch(err: any) {
    res.status(500).json({
      message: err?.message,
    });
  }
}