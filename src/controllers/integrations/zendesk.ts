import { Request, Response } from 'express';
import ENV from '@config/keys';
import axios from 'axios';
import { storeZendeskIntegrationCreds } from '@src/utils/helpers/integrations';

const CLIENT_ID = 'supervise-app';
const CLIENT_SECRET =
  '3e3a349bbaf2a4d1ea2ca5b5bd42dfc9e5554b028228cbd42cb2ede9a4c7cb64';
const REDIRECT_URI = `${ENV.SERVER_URL}/integrations/zendesk/callback`;
const SUBDOMAIN = 'd3v-supervisesupport';

export const zendeskAuth = (req: Request, res: Response) => {
  const userId = req.params.userId;

  if (userId) {
    const authUrl = `https://${SUBDOMAIN}.zendesk.com/oauth/authorizations/new?response_type=code&client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=read&state=${userId}`;
    res.redirect(authUrl);
  } else {
    res.status(404).json({ message: 'User not authorized!' });
  }
};

export const zendeskAuthCallback = async (req: Request, res: Response) => {
  if (req.query.error) {
    return res.json('Authentication Failed');
  }

  const url = `https://${SUBDOMAIN}.zendesk.com/oauth/tokens`;

  const Headers: object = {
    'Content-Type': 'application/json',
  };

  const config = {
    grant_type: 'authorization_code',
    code: req.query.code,
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    redirect_uri: `${REDIRECT_URI}`,
    scope: 'read',
  };

  try {
    const response = await axios.post(url, JSON.stringify(config), {
      headers: Headers,
    });

    if (!response.data.access_token) {
      return res.status(404).json({ message: 'Something went wrong' });
    }

    // Store the access token & refresh_token in a database or session or return to user
    storeZendeskIntegrationCreds(
      req.query.state as string,
      response.data.access_token
    );

    res.redirect(`${ENV.CLIENT_URL}`);
  } catch (error) {
    res.status(404).json({ msg: 'Something went wrong' });
    console.log(error);
  }
};

export const zendeskActivities = async (req: Request, res: Response) => {
  const url = `https://${SUBDOMAIN}.zendesk.com/api/v2/events.json`;

  try {
    const response = await axios.post(url, {
      headers: {
        Authorization: `Bearer 3f6a6b065677991bc4ab36c771d6bf62864d3f167132bbd22becd7a4939d5db5`,
      },
    });
    res.json({ events: response.data });
    res.send({ msg: 'success', data: response?.data });
  } catch (error) {
    res.status(404).json({ msg: 'Something went wrong' });
    console.log(error);
  }
};

