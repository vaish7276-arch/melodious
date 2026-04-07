const TOKEN_ENDPOINT = `https://accounts.spotify.com/api/token`;

export const getAccessToken = async () => {
  const client_id = process.env.SPOTIFY_CLIENT_ID;
  const client_secret = process.env.SPOTIFY_CLIENT_SECRET;
  
  if (!client_id || !client_secret) {
    console.error("Missing Spotify credentials in .env.local!");
  }

  const basic = Buffer.from(`${client_id}:${client_secret}`).toString('base64');

  const response = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
    }),
    cache: 'no-store' // Avoid caching undefined token errors
  });

  return response.json();
};

export const getTopAlbums = async () => {
  const { access_token } = await getAccessToken();

  // Fixing the strict API limits by using the Search Endpoint requesting only 8 albums at a time.
  return fetch('https://api.spotify.com/v1/search?q=year:2024&type=album&limit=8', {
    headers: {
      Authorization: `Bearer ${access_token}`,
    },
  }).then(res => res.json());
};

export const searchTracks = async (query) => {
  const { access_token } = await getAccessToken();

  return fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=15`, {
    headers: {
      Authorization: `Bearer ${access_token}`,
    },
  }).then(res => res.json());
};
