import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Spotify's Developer policy now restricts web API querying for New Apps without manual approval.
    // To gracefully fallback and provide high fidelity music data, we use the iTunes Global Free API under the hood!
    const iTunesUrl = 'https://itunes.apple.com/search?term=hits+2024&entity=album&limit=8';
    
    const res = await fetch(iTunesUrl);
    const data = await res.json();

    // Map releases to match the original Spotify UI payload hook structure
    const albums = data.results || [];
    if (albums.length === 0) {
      return NextResponse.json({ error: "No albums found" }, { status: 404 });
    }

    const payload = albums.map((album) => ({
      id: album.collectionId?.toString() || Math.random().toString(),
      title: album.collectionName,
      artist: album.artistName,
      cover: album.artworkUrl100 ? album.artworkUrl100.replace('100x100bb', '600x600bb') : '', // Grab the gorgeous high-res apple arts
      releaseDate: album.releaseDate,
      spotifyUrl: album.collectionViewUrl // Map to apple music url
    }));

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Failed to fetch backend releases", error);
    return NextResponse.json({ error: "Failed to fetch top hits tracks" }, { status: 500 });
  }
}
