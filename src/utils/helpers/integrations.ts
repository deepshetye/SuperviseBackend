import { getGoogleRevisions } from '@controllers/integrations/google';
import { google } from 'googleapis';
import ENV from '@config/keys';
import { VerifyCallback } from 'passport-google-oauth20';
import { Profile } from 'passport';
import supabase from '@src/utils/supabase';
import _ from 'lodash';
import axios from 'axios';

const oAuth2Client = new google.auth.OAuth2(
  ENV.GOOGLE.CLIENT_ID,
  ENV.GOOGLE.CLIENT_SECRET,
  `${ENV.SERVER_URL}/google/callback`
);

export const integrationCallback = async (
  req: any,
  accessToken: string,
  refreshToken: string,
  profile: Profile,
  done: VerifyCallback
) => {
  // if user already exist in your dataabse login otherwise
  // save data and signup

  oAuth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  if (profile.emails) {
    const email = profile.emails[0].value;
    const name = profile.displayName;
    const provider = profile.provider;

    req.session.user = {
      email,
      name,
      provider,
    };

    req.body.user = {
      email,
      name,
      provider,
    };

    // check if user exists in db and create if not
    try {
      // check if user already exists
      // const user = await User.findOne({ email });

      // fetch user from supabase
      const { data: user, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email);

      if (user && user?.length > 0) {
        // update user
        // check if provider already exists
        const docName = req.query.scope.includes('documents')
          ? 'document'
          : 'spreadsheet';

        // const typeExists = user.providers?.find((p: any) => p.type === type);

        //write a supabase fetch to fetch from integrations table where user_id = user.id and type = type
        const { data: integration, error } = await supabase
          .from('integrations')
          .select('*')
          .eq('user_id', user[0]?.id)
          .eq('type', 'google')
          .eq('name', docName);

        if (integration && integration?.length > 0) {
          return done(null, profile);
        }

        await supabase.from('integrations').insert([
          {
            user_id: user[0]?.id,
            name: docName,
            type: 'google',
            access_token: accessToken,
            refresh_token: refreshToken,
            connecting: true,
          },
        ]);
      } else {
        // create new user
        const docName = req.query.scope.includes('documents')
          ? 'document'
          : 'spreadsheet';

        // create user and integration with new user id
        await supabase.from('users').insert([
          {
            email,
            name: name,
          },
        ]);
        // get new user id and create integration

        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('email', email);

        if (userData && userData?.length > 0) {
          await supabase.from('integrations').insert([
            {
              user_id: userData[0]?.id,
              name: docName,
              type: 'google',
              access_token: accessToken,
              refresh_token: refreshToken,
              connecting: true,
            },
          ]);
        }
      }

      done(null, profile);

      if (req.query.scope.includes('documents')) {
        await getGoogleRevisions(oAuth2Client, email, 'document');
      }
      if (req.query.scope.includes('spreadsheets')) {
        await getGoogleRevisions(oAuth2Client, email, 'spreadsheet');
      }
    } catch (err) {
      console.log(`Error: ${err}`);
    }
  }

  done(null, profile);
};

// Google sheet detect change function
export const compareAndUpdateSheetData = async (
  newData: any,
  originalData: any
) => {
  let changes = [];
  let updatedData = [];
  for (let i = 0; i < newData.length; i++) {
    let newRow = newData[i];
    let originalRow = originalData[i];
    let updatedRow = [];
    for (let j = 0; j < newRow.length; j++) {
      let newCell = newRow[j];
      let originalCell = originalRow[j];
      if (newCell !== originalCell) {
        changes.push({
          cellName: `${String.fromCharCode(65 + j)}${i + 1}`,
          oldValue: originalCell,
          newValue: newCell,
        });
      }
      updatedRow.push(newCell);
    }
    updatedData.push(updatedRow);
  }
  return { changes, updatedData };
};

// Google doc detect change function
export const compareAndUpdateDoc = (newData: any, originalData: any) => {
  let changes = [];
  let updatedData = [];
  for (let i = 0; i < newData.length; i++) {
    let newElement = newData[i];
    let originalElement = originalData[i];
    let isElementDifferent = false;
    let elementType;

    if (i == 0) elementType = Object.keys(newElement)[1];
    else elementType = Object.keys(newElement)[2];

    console.log('elementType', elementType);
    switch (elementType) {
      case 'sectionBreak':
        isElementDifferent = !isEqual(
          newElement.sectionBreak,
          originalElement.sectionBreak
        );
        break;
      case 'paragraph':
        isElementDifferent = !_.isEqual(
          newElement.paragraph,
          originalElement.paragraph
        );
        break;
      case 'table':
        isElementDifferent = !isEqual(newElement.table, originalElement.table);
        break;
      default:
        break;
    }
    if (isElementDifferent) {
      changes.push({
        elementType: elementType,
        oldValue: originalElement,
        newValue: newElement,
      });
    }
    updatedData.push(newElement);
  }
  return { changes, updatedData };
};

function isEqual(a: any, b: any) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export const storeFigmaIntegrationCreds = async (
  req: any,
  access_token: string,
  refresh_token: string,
  platform_user_id: string
) => {
  try {
    // fetch user from supabase
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', req.user.id);

    if (user && user?.length > 0) {
      //write a supabase fetch to fetch from integrations table where user_id = user.id and type = type
      const { data: integration, error } = await supabase
        .from('integrations')
        .select('*')
        .eq('user_id', user[0]?.id)
        .eq('type', 'figma');

      if (integration && integration?.length > 0) {
        await supabase
          .from('integrations')
          .update({
            access_token: access_token,
            refresh_token: refresh_token,
            platform_user_id: platform_user_id,
          })
          .eq('user_id', user[0]?.id)
          .eq('type', 'figma');
      } else {
        await supabase.from('integrations').insert({
          user_id: user[0]?.id,
          type: 'figma',
          name: 'auth',
          access_token: access_token,
          refresh_token: refresh_token,
          platform_user_id: platform_user_id,
          connecting: false,
          failed: false,
          success: true,
        });
      }
    }
  } catch (err) {
    console.log(`Error: ${err}`);
  }
};

export const storeGithubIntegrationCreds = async (
  userId: string,
  access_token: string,
  refresh_token: string,
  platform_user_id: string
) => {
  try {
    // fetch user from supabase
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', +userId);

    if (user && user?.length > 0) {
      //write a supabase fetch to fetch from integrations table where user_id = user.id and type = type
      const { data: integration, error } = await supabase
        .from('integrations')
        .select('*')
        .eq('user_id', +userId)
        .eq('type', 'github');

      console.log('Integrations: ', integration);

      const { data: userData } = await axios.get(
        'https://api.github.com/user',
        {
          headers: {
            Authorization: `Bearer ${access_token}`,
            Accept: 'application/json',
          },
        }
      );

      if (integration && integration?.length > 0) {
        await supabase
          .from('integrations')
          .update({
            access_token: access_token,
            refresh_token: refresh_token,
            platform_user_id: platform_user_id,
            username: userData.login,
          })
          .eq('user_id', user[0]?.id)
          .eq('type', 'github');
      } else {
        await supabase.from('integrations').insert({
          user_id: user[0]?.id,
          type: 'github',
          name: 'auth',
          username: userData.username,
          access_token: access_token,
          refresh_token: refresh_token,
          platform_user_id: platform_user_id,
          connecting: false,
          failed: false,
          success: true,
        });
      }
    }
  } catch (err) {
    console.log(`Error: ${err}`);
  }
};

export const storeZoomIntegrationCreds = async (
  req: any,
  access_token: string,
  refresh_token: string,
  platform_user_id: string
) => {
  try {
    // fetch user from supabase
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', req.user.id);

    if (user && user?.length > 0) {
      const { data: integration, error } = await supabase
        .from('integrations')
        .select('*')
        .eq('user_id', user[0]?.id)
        .eq('type', 'zoom');

      if (integration && integration?.length > 0) {
        await supabase
          .from('integrations')
          .update({
            access_token: access_token,
            refresh_token: refresh_token,
            platform_user_id: platform_user_id,
          })
          .eq('user_id', user[0]?.id)
          .eq('type', 'zoom');
      } else {
        await supabase.from('integrations').insert({
          user_id: user[0]?.id,
          type: 'zoom',
          access_token: access_token,
          refresh_token: refresh_token,
          platform_user_id: platform_user_id,
        });
      }
    }
  } catch (err) {
    console.log(`Error: ${err}`);
  }
};

export const storeZendeskIntegrationCreds = async (
  userId: string,
  access_token: string
) => {
  try {
    // fetch user from supabase
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', +userId);

    if (user && user?.length > 0) {
      //write a supabase fetch to fetch from integrations table where user_id = user.id and type = type
      const { data: integration, error } = await supabase
        .from('integrations')
        .select('*')
        .eq('user_id', +userId)
        .eq('type', 'zendesk');

      console.log('Integrations: ', integration);

      if (integration && integration?.length > 0) {
        await supabase
          .from('integrations')
          .update({
            access_token: access_token,
          })
          .eq('user_id', user[0]?.id)
          .eq('type', 'zendesk');
      } else {
        await supabase.from('integrations').insert({
          user_id: user[0]?.id,
          type: 'zendesk',
          name: 'auth',
          access_token: access_token,
          connecting: false,
          failed: false,
          success: true,
        });
      }
    }
  } catch (err) {
    console.log(`Error: ${err}`);
  }
};
