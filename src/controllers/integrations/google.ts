import passport from 'passport';

import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

import _ from 'lodash';
import supabase from '@src/utils/supabase';

const sheets = google.sheets('v4');
const docs = google.docs('v1');
const drive = google.drive('v3');

export const googleAuthSheets = passport.authenticate('google', {
  scope: [
    'email',
    'profile',
    'https://www.googleapis.com/auth/spreadsheets',
    'https://www.googleapis.com/auth/drive',
  ],
  accessType: 'offline',
});

export const googleAuthDocs = passport.authenticate('google', {
  scope: [
    'email',
    'profile',
    'https://www.googleapis.com/auth/documents',
    'https://www.googleapis.com/auth/drive',
  ],
  accessType: 'offline',
});

export const googleAuthCallback = passport.authenticate('google', {
  failureRedirect: '/login/failed',
});

// Path: src/controllers/auth/base.ts

export async function getSheetContents(
  oAuth2Client: OAuth2Client,
  sheetId: string | null | undefined
) {
  if (!sheetId) return console.log(`No sheet ID provided.`);
  const res = await sheets.spreadsheets.values.get({
    auth: oAuth2Client,
    spreadsheetId: sheetId,
    range: 'A1:Z1000', // specify the range of cells you want to retrieve
  });
  return JSON.stringify(res.data.values);
}

export async function getDocContents(
  oAuth2Client: OAuth2Client,
  docId: string | null | undefined
) {
  if (!docId) return console.log(`No doc ID provided.`);
  const res = await docs.documents.get({
    auth: oAuth2Client,
    documentId: docId,
  });

  if (!res.data.body) return '';
  return JSON.stringify(res.data.body.content);
}

export const getGoogleRevisions = async (
  oAuth2Client: OAuth2Client,
  email: string,
  type: string
) => {
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('*')
    .eq('email', email);

  try {
    const res = await drive.files.list({
      auth: oAuth2Client,
      q: `mimeType='application/vnd.google-apps.${type}' and trashed = false and 'me' in writers`,
      fields: 'nextPageToken, files(id, name,createdTime,modifiedTime)',
    });
    if (!res) return console.log(`No data found.`);
    const files = res.data.files;

    if (!userData || userData?.length === 0)
      return console.log(`No data found.`);

    if (files) {
      for await (const file of files) {
        if (!file.id) return console.log(`No data found.`);

        // check if file already exists in supabase
        const { data: existingFile, error: fileError } = await supabase
          .from('files')
          .select('*')
          .eq('id', file.id);

        if (existingFile && existingFile.length > 0) {
          console.log('file already exists');
          continue;
        }

        let fileContent;

        if (type === 'document') {
          fileContent = await getDocContents(oAuth2Client, file.id);
        } else if (type === 'spreadsheet') {
          fileContent = await getSheetContents(oAuth2Client, file.id);
        }

        console.log('fileContent==>', fileContent);

        await supabase.from('files').insert([
          {
            id: file.id as string,
            file_created_at: file.createdTime as string,
            name: file.name as string,
            content: fileContent,
            owner: userData[0].id,
            file_updated_at: file.modifiedTime as string,
            type: type,
          },
        ]);

        try {
          // if the revision already exists, skip it using supabase

          const { data: existingRevision, error: revisionError } =
            await supabase.from('revisions').select('*').eq('file_id', file.id);

          if (existingRevision && existingRevision?.length > 0) {
            console.log(`${type} Revision already exists, skipping.`);
            continue;
          }

          const revisionsSingle = await drive.revisions.list({
            auth: oAuth2Client,
            fileId: file.id,
            fields:
              'revisions(id,modifiedTime,lastModifyingUser(emailAddress,displayName))',
          });

          if (!revisionsSingle) return console.log(`No data found.`);
          const revisions = revisionsSingle.data.revisions;

          if (revisions) {
            console.log('File name==>', file.name);

            // loop through the revisions and get the lastModifyingUser
            for await (const revision of revisions) {
              const revisionContent = {
                edited_at: revision.modifiedTime,
                edited_by_email: revision.lastModifyingUser?.emailAddress,
                edited_by_name: revision.lastModifyingUser?.displayName,
                changes: '',
                owner: userData[0].id,
                file_id: file.id,
              };

              console.log(revisionContent);

              // insert the revision into the database supabase
              const { error } = await supabase
                .from('revisions')
                .insert([revisionContent]);

              console.log('Revision error', error);

              // save the revision to the database
            }
          }

          // get user data
        } catch (err) {
          if (err) return console.log(`The API returned an error: ${err}`);
        }
      }

      if (userData && userData.length > 0) {
        // get integration with user id and integration type and name and update success to true
        const { data: integrationData, error: integrationError } =
          await supabase
            .from('integrations')
            .select('*')
            .eq('user_id', userData[0].id)
            .eq('type', 'google')
            .eq('name', type);

        console.log('integrationData', integrationData);
        console.log('integrationError', integrationError);

        if (integrationData && integrationData.length > 0) {
          const { data: updateData, error: updateError } = await supabase
            .from('integrations')
            .update({ success: true, connecting: false })
            .eq('id', integrationData[0].id);

          console.log('updateData', updateData);
          console.log('updateError', updateError);
        }
      }
    }
  } catch (err) {
    if (userData && userData.length > 0) {
      // get integration with user id and integration type and name and update success to true
      const { data: integrationData, error: integrationError } = await supabase
        .from('integrations')
        .select('*')
        .eq('user_id', userData[0].id)
        .eq('type', 'google')
        .eq('name', type);

      if (integrationData && integrationData.length > 0) {
        const { data: updateData, error: updateError } = await supabase
          .from('integrations')
          .update({ failed: true, connecting: false })
          .eq('id', integrationData[0].id);
      }
    }

    if (err) return console.log(`The API returned an error: ${err}`);
  }
};

export const setProcessingFiles = async (
  oAuth2Client: OAuth2Client,
  email: string,
  type: string
) => {
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('*')
    .eq('email', email);

  try {
    const res = await drive.files.list({
      auth: oAuth2Client,
      q: `mimeType='application/vnd.google-apps.${type}' and trashed = false and 'me' in writers`,
      fields: 'nextPageToken, files(id, name,createdTime,modifiedTime)',
    });
    if (!res) return console.log(`No data found.`);
    const files = res.data.files;

    if (!userData || userData?.length === 0)
      return console.log(`No data found.`);

    if (files) {
      for await (const file of files) {
        if (!file.id) return console.log(`No data found.`);
        // check if file already exists in supabase
        const { data: existingFile, error: fileError } = await supabase

          .from('processing')
          .select('*')
          .eq('file_id', file.id);

        if (existingFile && existingFile.length > 0) {
          console.log('file already exists');
          continue;
        }

        await supabase.from('processing').insert([
          {
            file_id: file.id as string,
            last_processed: new Date().toISOString(),
          },
        ]);
      }
    }
  } catch (err) {
    if (err) return console.log(`The API returned an error: ${err}`);
  }
};
