import { Request, Response } from 'express';
import ENV from '@config/keys';
import axios from 'axios';
import { storeFigmaIntegrationCreds } from '@src/utils/helpers/integrations';

const CLIENT_ID = 'wxm5AXx9oGEmHizQ9xYy45';
const CLIENT_SECRET = '9QphRYsJmRUCexGSf8uQ0ds4mzFIUT';
const REDIRECT_URI = `${ENV.SERVER_URL}/integrations/figma/callback`;

export const figmaAuth = async (req: Request, res: Response) => {
  const authUrl = `https://www.figma.com/oauth?client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=org:activity_log_read&state=dsjk&response_type=code`;
  res.redirect(authUrl);
};

export const figmaAuthCallback = async (req: Request, res: Response) => {
  const callbackUrl =
    req.query.redirect_uri +
    '?code=' +
    req.query.code +
    '&state=' +
    req.query.state;

  console.log(req.query);

  try {
    const response = await axios.post(
      `https://www.figma.com/api/oauth/token?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}&redirect_uri=${REDIRECT_URI}&code=${req.query.code}&grant_type=authorization_code`
    );

    // TODO: Store the access token & refresh_token in a database or session or return to user
    storeFigmaIntegrationCreds(
      req,
      response.data.access_token,
      response.data.refresh_token,
      response.data.user_id
    );

    // TODO: Store the req.query.code in a user database

    res.send('Authentication successful');
  } catch (error) {
    res.status(404).json({ msg: 'Something went wrong' });
    console.log(error);
  }
};

export const figmaAuthTokenRefresh = async (req: Request, res: Response) => {
  const refreshToken = `figur_uCw8xc2OcsJjihBboYQw3OFAwy3ergizNI95UkQ0T1UKsxuBkncazg`;
  // const refreshToken = req.query.refreshToken;

  try {
    const response = await axios.post(
      `https://www.figma.com/api/oauth/refresh?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}&refresh_token=${refreshToken}`
    );

    console.log(response.data);
    // response.data = {
    //   "access_token": <TOKEN>,
    //   "expires_in": <EXPIRATION (in seconds)>,
    // }

    res.json({ accessToken: response.data.access_token });
  } catch (error) {
    res.status(404).json({ msg: 'Something went wrong' });
    console.log(error);
  }
};

export const figmaActivities = async (req: Request, res: Response) => {
  const accessToken = `figur_uCw8xc2OcsJjihBboYQw3OFAwy3ergizNI95UkQ0T1UKsxuBkncazg`;
  // const accessToken = req.params.refreshToken;

  try {
    const response = await axios.get(
      `https://api.figma.com/v1/activity_logs?limit=1`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    console.log(response.data);

    res.json({ events: response.data });
  } catch (error) {
    res.status(404).json({ msg: 'Something went wrong' });
    console.log(error);
  }
};
