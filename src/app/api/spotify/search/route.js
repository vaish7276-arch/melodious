import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    
    if (!query) {
      return NextResponse.json({ error: "No search query provided" }, { status: 400 });
    }

    // Connect to the global iTunes API, forcing region to India (country=IN) to capture local Bollywood tracks
    // and expanding the limit to 50 to provide extensive search results.
    const iTunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=50&country=IN`;
    const res = await fetch(iTunesUrl);
    const data = await res.json();

    const tracks = data.results || [];
    
    const payload = tracks.map((track) => {
        // Ensure formatting matches UI structure exactly
        return {
            id: track.trackId?.toString() || Math.random().toString(),
            title: track.trackName,
            artist: track.artistName,
            album: track.collectionName || 'Single',
            cover: track.artworkUrl100 ? track.artworkUrl100.replace('100x100bb', '600x600bb') : '',
            // Format MS to standard duration string
            duration: track.trackTimeMillis ? `${Math.floor(track.trackTimeMillis / 60000)}:${((track.trackTimeMillis % 60000) / 1000).toFixed(0).padStart(2, '0')}` : '3:00',
            // Default file points directly to the real iTunes preview url! This is globally accessible and extremely fast.
            file: track.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        };
    });

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Failed to search tracks", error);
    return NextResponse.json({ error: "Failed to search tracks" }, { status: 500 });
  }
}
