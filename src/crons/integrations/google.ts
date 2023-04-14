import supabase from '@src/utils/supabase';
// import { redisClient } from '../../../index';
import { google } from 'googleapis';
import ENV from '@config/keys';
import { OAuth2Client } from 'google-auth-library';
import {
  getDocContents,
  getGoogleRevisions,
  getSheetContents,
  setProcessingFiles,
} from '@src/controllers/integrations/google';
import { localStorage } from '../../../index';
import _ from 'lodash';

const oAuth2Client = new google.auth.OAuth2(
  ENV.GOOGLE.CLIENT_ID,
  ENV.GOOGLE.CLIENT_SECRET,
  `${ENV.SERVER_URL}/google/callback`
);

const sheets = google.sheets('v4');
const docs = google.docs('v1');
const drive = google.drive('v3');

// Async function to run on each file
async function processFile(data: any) {
  // Your logic here
  const { data: file, error } = await supabase
    .from('files')
    .select('*')
    .eq('id', data.file_id);

  if (file && file.length > 0) {
    // get file owner
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', file[0].owner);

    if (user && user.length > 0) {
      // get user integration
      const { data: integration, error: integrationError } = await supabase
        .from('integrations')
        .select('*')
        .eq('user_id', user[0].id)
        .eq('type', 'google')
        .eq('name', file[0].type);

      if (integration && integration.length > 0) {
        oAuth2Client.setCredentials({
          access_token: integration[0].access_token,
          refresh_token: integration[0].refresh_token,
        });

        // get file content
        if (file[0].type === 'spreadsheet') {
          const data = await getSheetContents(oAuth2Client, file[0].id);
          console.log(
            'isEqual Sheets',
            _.isEqual(JSON.parse(data || ''), JSON.parse(file[0].content))
          );
          if (!_.isEqual(JSON.parse(data || ''), JSON.parse(file[0].content))) {
            // get the difference only
            const res = await sheets.spreadsheets.get({
              auth: oAuth2Client,
              fields: 'lastModifyingUser',
              spreadsheetId: file[0].id,
            });

            console.log('res', res.data);

            const diff = _.differenceWith(
              JSON.parse(data || ''),
              JSON.parse(file[0].content),
              _.isEqual
            );
          }
        } else if (file[0].type === 'document') {
          const data = await getDocContents(oAuth2Client, file[0].id);

          console.log(
            'isEqual doc',
            _.isEqual(JSON.parse(data || ''), JSON.parse(file[0].content))
          );

          if (!_.isEqual(JSON.parse(data || ''), JSON.parse(file[0].content))) {
            // get the difference only
            const res = await sheets.spreadsheets.get({
              auth: oAuth2Client,
              fields: 'lastModifyingUser',
              spreadsheetId: file[0].id,
            });

            console.log('res', res.data);

            const diff = _.differenceWith(
              JSON.parse(data || ''),
              JSON.parse(file[0].content),
              _.isEqual
            );
          }
        }
      }
    }
  }
}

// Cron schedule to run every 10 seconds
export const checkFileChanges = async () => {
  // Check if any instances are already running
  const isRunning = localStorage.getItem('isRunning');
  if (isRunning) {
    console.log('Function already running, skipping this run');
    return;
  }

  try {
    // const isRunning = await redisClient.get('isRunning');

    // Set the isRunning key to prevent other instances from running
    // await redisClient.set('isRunning', 'true');
    localStorage.setItem('isRunning', 'true');

    // Fetch the array of files from the Supabase table
    const { data: files, error } = await supabase
      .from('processing')
      .select('*')
      .order('last_processed', { ascending: true });

    const filesSorted = _.sortBy(files, 'last_processed');

    if (error) {
      console.error(error);
    }

    if (filesSorted) {
      // Process each file
      for await (const file of filesSorted) {
        await processFile(file);
      }
    }
  } catch (error) {
    console.error(error);
  } finally {
    // Clear the isRunning key to allow other instances to run
    // await redisClient.del('isRunning');
    console.log('removing isRunning');
    localStorage.removeItem('isRunning');
  }
};

export const checkNewFiles = async () => {
  // Check if any instances are already running

  // const isRunning = await redisClient.get('isRunningNewFiles');
  const isRunning = localStorage.getItem('isRunningNewFiles');
  if (isRunning) {
    console.log('Function already running, skipping this run');
    return;
  }

  try {
    // Set the isRunning key to prevent other instances from running
    // await redisClient.set('isRunningNewFiles', 'true');
    localStorage.setItem('isRunningNewFiles', 'true');

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*');

    if (userData) {
      // Process each file
      for await (const user of userData) {
        const { data: integrationData, error: integrationError } =
          await supabase
            .from('integrations')
            .select('*')
            .eq('user_id', user.id)
            .eq('type', 'google');

        if (integrationData && integrationData.length > 0) {
          for await (const integration of integrationData) {
            oAuth2Client.setCredentials({
              access_token: integration.access_token,
              refresh_token: integration.refresh_token,
            });

            await getGoogleRevisions(
              oAuth2Client,
              user.email,
              integration.name
            );

            await setProcessingFiles(
              oAuth2Client,
              user.email,
              integration.name
            );
          }
        }
      }
    }
  } catch (error) {
    console.error(error);
  } finally {
    // Clear the isRunning key to allow other instances to run
    // await redisClient.del('isRunningNewFiles');
    localStorage.removeItem('isRunningNewFiles');
  }
};
