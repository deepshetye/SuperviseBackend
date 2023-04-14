import { Request, Response } from 'express';
import ENV from '@config/keys';
import axios, { AxiosResponse } from 'axios';
import { storeGithubIntegrationCreds } from '@src/utils/helpers/integrations';
import supabase from '@src/utils/supabase';

const REDIRECT_URI = `${ENV.SERVER_URL}/integrations/github/callback`;

export const githubAuth = async (req: Request, res: Response) => {
  const userId = req.params.userId;

  if (userId) {
    const authUrl = `https://github.com/login/oauth/authorize?client_id=${ENV.GITHUB.CLIENT_ID}&redirect_uri=${REDIRECT_URI}&state=${userId}&scope=admin:org_hook%20admin:repo_hook`;
    res.redirect(authUrl);
  } else {
    res.status(404).json({ message: 'User not authorized!' });
  }
};

export const githubAuthCallback = async (req: Request, res: Response) => {
  console.log(req);

  try {
    let response = await axios.post(
      `https://github.com/login/oauth/access_token?client_id=${ENV.GITHUB.CLIENT_ID}&client_secret=${ENV.GITHUB.CLIENT_SECRET}&code=${req.query.code}&redirect_uri=${REDIRECT_URI}`,
      {},
      {
        headers: {
          Accept: 'application/json',
        },
      }
    );

    if (!response.data.access_token) {
      return res.status(404).json({ message: 'Something went wrong' });
    }

    // Store the access token & refresh_token in a database or session or return to user
    storeGithubIntegrationCreds(
      req.query.state as string,
      response.data.access_token,
      response.data.refresh_token,
      response.data.user_id
    );

    res.redirect(`${ENV.CLIENT_URL}`);
  } catch (error) {
    res.status(404).json({ message: 'Something went wrong' });
    console.log(error);
  }
};

export const githubAuthTokenRefresh = async (req: Request, res: Response) => {
  const refreshToken = `ghr_GDkE1Q9PBMsMn4Kivc7IGTEcAyg2NYTYVpKb5udMkvbqjgQeK3V0tLyTd3N65Gamdx7C9e2JuaFQ`;
  // const refreshToken = req.query.refreshToken;

  try {
    const response = await axios.post(
      `https://github.com/login/oauth/access_token?client_id=${ENV.GITHUB.CLIENT_ID}&client_secret=${ENV.GITHUB.CLIENT_SECRET}&refresh_token=${refreshToken}&grant_type=refresh_token`,
      {},
      {
        headers: {
          Accept: 'application/json',
        },
      }
    );

    console.log(response.data);
    // response.data = {
    //    access_token=ghu_7E6BTyJiwgLaVpjfL8G4T67gCyY7dV17BKlV&expires_in=28800&refresh_token=ghr_nc7h8v6gzbQqgGCkZmgj1AJwpHs1REQJj9lsRCrn2NsQHpQuWs1mEYymBYjDdMtZL9BIiT3Lgy2p&refresh_token_expires_in=15897600&scope=&token_type=bearer
    // }

    res.json({ accessToken: response.data.access_token });
  } catch (error) {
    res.status(404).json({ message: 'Something went wrong' });
    console.log(error);
  }
};

export const githubActivities = async (req: Request, res: Response) => {
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('*, integrations(*)')
    .eq('email', req.user)
    .eq('integrations.type', 'github');

  if (!userData) {
    return res.status(404).json({ message: 'User not found' });
  }

  try {
    const response = await axios.get(
      `https://api.github.com/users/${userData[0].integrations[0].username}/events`,
      {
        headers: {
          Authorization: `Bearer ${userData[0].integrations[0].access_token}`,
        },
      }
    );

    console.log(response);

    res.json({ events: response.data });
  } catch (error) {
    res.status(404).json({ message: 'Something went wrong' });
    console.log(error);
  }
};

export const githubWebHook = async (req: Request, res: Response) => {
  const event = req.headers['x-github-event'];
  const payload = req.body;

  console.log(`Received ${event} event`);

  const ownerUsername = payload.repository.owner.login;
  const repositoryName = payload.repository.full_name;
  const repositoryId = payload.repository.id;
  const repositoryCreatedAt = payload.repository.created_at;
  const repositoryUpdatedAt = payload.repository.updated_at;

  let file: any;

  try {
    const { data: integrations, error: userError } = await supabase
      .from('integrations')
      .select('*, users(*)')
      .eq('type', 'github')
      .eq('name', 'auth')
      .eq('username', ownerUsername);

    if (integrations && integrations.length > 0) {
      const { data: files, error: filesError } = await supabase
        .from('files')
        .select('*')
        .eq('owner', integrations[0].users.id)
        .eq('type', 'github')
        .eq('name', repositoryName);

      if (files && files.length > 0) {
        file = files[0];
      } else {
        file = {
          id: repositoryId as string,
          file_created_at: repositoryCreatedAt as string,
          name: repositoryName as string,
          content: '',
          owner: integrations[0].users.id,
          file_updated_at: repositoryUpdatedAt as string,
          type: 'github',
        };

        await supabase.from('files').insert(file);
      }

      const { data } = await axios.get(
        `https://api.github.com/users/${payload.sender.login}`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${integrations[0].access_token}`,
            'X-GitHub-Api-Version': '2022-11-28',
          },
        }
      );

      let revisionContent = {
        edited_at: repositoryUpdatedAt,
        edited_by_email: data.email,
        edited_by_name: data.name,
        changes: '',
        owner: integrations[0].users.id,
        file_id: repositoryId,
      };

      switch (event) {
        case 'create':
          revisionContent.changes = `Created new branch: ${payload.ref}`;
          await supabase.from('revisions').insert([revisionContent]);
          break;

        case 'delete':
          revisionContent.changes = `Deleted branch: ${payload.ref}`;
          await supabase.from('revisions').insert([revisionContent]);
          break;

        case 'fork':
          revisionContent.changes = `Forked branch: ${payload.forkee.full_name}`;
          await supabase.from('revisions').insert([revisionContent]);
          break;

        case 'issues':
          revisionContent.changes = `${
            payload.action == 'opened' ? 'Created new' : 'Deleted'
          } issue: ${payload.issue.title}`;
          await supabase.from('revisions').insert([revisionContent]);
          break;

        case 'pull_request':
          revisionContent.changes = `${
            payload.action == 'opened'
              ? 'Created new pull request'
              : 'Closed Pull Request'
          }: ${payload.pull_request.title}`;
          await supabase.from('revisions').insert([revisionContent]);
          break;

        case 'push':
          revisionContent.changes = `Pushed a commit: ${payload.head_commit.message}`;

          revisionContent.edited_by_email = !!payload.head_commit.author
            ? payload.head_commit.author.email
            : payload.pusher.email;
          revisionContent.edited_by_name = !!payload.head_commit.author
            ? payload.head_commit.author.name
            : payload.pusher.name;

          await supabase.from('revisions').insert([revisionContent]);
          break;

        default:
          res.sendStatus(400);
          return;
      }
    } else {
      return res.status(400).json('No owner found!');
    }
  } catch (error) {
    return res.status(400).json('Something went wrong!');
  }

  res.sendStatus(200);
};
