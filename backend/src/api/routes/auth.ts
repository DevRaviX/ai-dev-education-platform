import express from "express";
import axios from "axios";
import { google } from "googleapis";

const router = express.Router();

router.get("/auth/youtube", (req, res) => {
    const oauth2Client = new google.auth.OAuth2(
        process.env.YOUTUBE_CLIENT_ID,
        process.env.YOUTUBE_CLIENT_SECRET,
        "http://localhost:3001/auth/youtube/callback"
    );

    const authUrl = oauth2Client.generateAuthUrl({
        access_type: "offline",
        prompt: "consent",
        scope: ["https://www.googleapis.com/auth/youtube.upload"]
    });

    res.redirect(authUrl);
});

router.get("/auth/youtube/callback", async (req, res) => {
  const code = req.query.code as string;

  if (!code) {
    return res.status(400).send("Missing authorization code");
  }

  try {
    const oauth2Client = new google.auth.OAuth2(
        process.env.YOUTUBE_CLIENT_ID,
        process.env.YOUTUBE_CLIENT_SECRET,
        "http://localhost:3001/auth/youtube/callback"
    );

    const { tokens } = await oauth2Client.getToken(code);
    const refreshToken = tokens.refresh_token;

    if (!refreshToken) {
        return res.status(400).send(`
            <h2>Almost there!</h2>
            <p>Google didn't return a refresh token. This happens if you've already authorized the app before.</p>
            <p>To fix this, go to <a href="https://myaccount.google.com/connections" target="_blank">Google Account Connections</a>, remove access for this app, and then try authenticating again.</p>
        `);
    }

    console.log("REFRESH TOKEN:", refreshToken);

    res.send(`
      <h2>YouTube Authorization Successful</h2>
      <p>Copy this refresh token and put it in your .env file as YOUTUBE_REFRESH_TOKEN:</p>
      <pre style="background: #111; color: #0f0; padding: 10px; border-radius: 5px;">${refreshToken}</pre>
      <p>After updating .env, manually restart your backend server!</p>
    `);

  } catch (error: any) {
    console.error("OAuth Exchange Error:", error);
    res.status(500).send(`
        <h2>OAuth Failed</h2>
        <p>There was an error exchanging the auth code.</p>
        <pre>${error.message}</pre>
    `);
  }
});

export default router;
