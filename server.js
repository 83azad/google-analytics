const fs = require("fs");
const express = require("express");
const { google } = require("googleapis");

const app = express();
const port = 3000;

// Load OAuth credentials (replace path with your client_secret.json)
const credentials = require("./client_secret.json");

const { client_id, client_secret, redirect_uris } = credentials.web;
const oAuth2Client = new google.auth.OAuth2(
  client_id,
  client_secret,
  "http://localhost:3000/oauth2callback"
);

// Step 1: Ask user to authenticate
app.get("/", (req, res) => {
    
    
  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/analytics.readonly"],
  });
  res.send(`<a href="${authUrl}">Authenticate with Google</a>`);
});

// Step 2: Google redirects back with code
app.get("/oauth2callback", async (req, res) => {
  const { code } = req.query;
  const { tokens } = await oAuth2Client.getToken(code);
  oAuth2Client.setCredentials(tokens);

  // Save refresh token for reuse
  fs.writeFileSync("tokens.json", JSON.stringify(tokens));

  res.send("Authentication successful! You can close this window and run reports.");
});

// Step 3: Example GA4 Report
app.get("/report", async (req, res) => {
  const tokens = JSON.parse(fs.readFileSync("tokens.json"));
  oAuth2Client.setCredentials(tokens);

  const analyticsData = google.analyticsdata({
    version: "v1beta",
    auth: oAuth2Client,
  });

  const propertyId = "351764851"; // Replace with your GA4 property

  const response = await analyticsData.properties.runReport({
    property: `properties/${propertyId}`,
    requestBody: {
      dateRanges: [{ startDate: "2020-03-31", endDate: "today" }],
      dimensions: [{ name: "city" }],
      metrics: [{ name: "activeUsers" }],
    },
  });

  res.json(response.data);
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
