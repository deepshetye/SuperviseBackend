import { Request, Response } from "express";
import ENV from "@config/keys";
import axios from "axios";
import { storeZoomIntegrationCreds } from "@src/utils/helpers/integrations";
import supabase from "@src/utils/supabase";

const CLIENT_ID = "xjnOZKa6Tl2DmwKI8H_AQ";
const CLIENT_SECRET = "w30GauFZtXbdVxuFckT5XQMiDlhkXML6";
const REDIRECT_URI = `${ENV.SERVER_URL}/integrations/zoom/callback`;

export const zoomAuth = (req: Request, res: Response) => {
  const authUrl = `https://zoom.us/oauth/authorize?response_type=code&client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}`;
  res.redirect(authUrl);
};

export const zoomAuthCallback = async (req: Request, res: Response) => {
  const url = `https://zoom.us/oauth/token`;
  const Headers: object = {
    Authorization: `Basic ${Buffer.from(
      CLIENT_ID + ":" + CLIENT_SECRET
    ).toString("base64")}`,
  };
  const config = {
    grant_type: "authorization_code",
    code: req.query.code,
    redirect_uri: `${REDIRECT_URI}`,
  };
  try {
    const response = await axios.post(url, null, {
      headers: Headers,
      params: config,
    });
    const access_token = response?.data?.access_token;
    if (access_token) {
      const userUrl = `https://api.zoom.us/v2/users/me`;
      const userConfig = {
        headers: {
          Authorization: `Bearer ${access_token}`,
        },
      };
      const userResponse: any = await axios
        .get(userUrl, userConfig)
        .catch((err) => console.log(err));

        if (userResponse?.data?.id) {
          storeZoomIntegrationCreds(
            req,
            response.data?.access_token,
            response.data?.refresh_token,
            userResponse?.data?.id
          );
          res.redirect(`https://app.supervise.work/dashboard?id=${userResponse?.data?.id}&token=${access_token}`);
        }
    }
  } catch (error) {
    res.status(404).json({ msg: "Something went wrong 1" });
    console.log(error);
  }
};

export const zoomAuthTokenRefresh = async (req: Request, res: Response) => {
  const refreshToken = req.query.refreshToken;
  try {
    const response = await axios.post(
      `https://zoom.us/oauth/token?client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}&refresh_token=${refreshToken}`
    );
    console.log(response.data);
    res.json({ accessToken: response.data.access_token });
  } catch (error) {
    res.status(404).json({ msg: "Something went wrong" });
    console.log(error);
  }
};

export const zoomActivities = async (req: Request, res: Response) => {
  const config = {
    headers: {
      Authorization: req.headers.authorization,
    },
  };

  if (req.query.field === "userDetails") {
    const url = `https://api.zoom.us/v2/users/me`;
    if (req.headers.authorization !== "") {
      try {
        const response = await axios.get(url, config);
        res.send({ msg: "success", data: response?.data });
      } catch (error) {
        res.status(404).json({ msg: "Something went wrong" });
      }
    }
  } else if (req.query.field === "meetinglist") {
    const url = `https://api.zoom.us/v2/users/${req.query.id}/meetings?type=previous_meetings`;
    if (req.headers.authorization !== "") {
      try {
        const response = await axios.get(url, config);
        res.send({ msg: "success", data: response?.data });
      } catch (error) {
        res.status(404).json({ msg: "Something went wrong" });
      }
    }
  } else if (req.query.field === "meetingDetails") {
    const url = `https://api.zoom.us/v2/past_meetings/${req.query.id}/participants`;
    if (req.headers.authorization !== "") {
      try {
        const response = await axios.get(url, config);
        res.send({ msg: "success", data: response?.data });
      } catch (error) {
        res.status(404).json({ msg: "Something went wrong" });
      }
    }
  }
};
