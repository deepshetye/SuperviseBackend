// create a basic welcome meaage controller

import { compareAndUpdateDoc } from '@src/utils/helpers/integrations';
import supabase from '@src/utils/supabase';
import { Request, Response } from 'express';
import { google } from 'googleapis';
import ENV from '@config/keys';

const docs = google.docs('v1');

const oAuth2Client = new google.auth.OAuth2(
  ENV.GOOGLE.CLIENT_ID,
  ENV.GOOGLE.CLIENT_SECRET,
  `${ENV.SERVER_URL}/google/callback`
);

export const Message = async (req: Request, res: Response) => {
  try {
    // get doc contents from file table in supabase
    // const { data: docContents, error } = await supabase
    //   .from('files')
    //   .select('content')
    //   .eq('owner', 1)
    //   .eq('id', '1-i1dM7MQjeviAV55DqWLZWUqpxxQ972sXSDyrGtQ-OI');
    // oAuth2Client.setCredentials({
    //   access_token:
    //     'ya29.a0AVvZVsqz5MHBWu49NXFgtNAi5K0VTkiWf24T47TTBa5vZv13veKQLOrUu1nuOd9Gj0SZj2Akem12WYGVZ06oowaWqL-NjE-uno4tW5d-KwZdjB_jaqn4P_BT2FZgSEChqCcr4W_u20AjnVARgyhmfuZ7rGOjaCgYKAZESARMSFQGbdwaIR0G3LuIDFLGSk4gDFFfpng0163',
    //   refresh_token:
    //     '1//03zaoWEOc8_AGCgYIARAAGAMSNwF-L9IrywmmKd2A-6Tz08inPc2IfUTt-nO9Cn3TV3HgYyn1IaV80u7yd_5K28xcVLq064dQSIQ',
    // });
    // const res1 = await docs.documents.get({
    //   auth: oAuth2Client,
    //   documentId: '1-i1dM7MQjeviAV55DqWLZWUqpxxQ972sXSDyrGtQ-OI',
    // });
    // if (docContents)
    //   res.status(200).json({
    //     changes: compareAndUpdateDoc(
    //       res1.data.body?.content,
    //       JSON.parse(docContents[0].content)
    //     ).changes,
    //   });
  } catch (error: any) {
    console.log(`[ERROR]: ${error.message}`);
    res.status(500).json({
      message: 'Server Error',
    });
  }
};
export default Message;
