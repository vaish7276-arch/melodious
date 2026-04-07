"use client";

import { useState, useRef, useEffect } from 'react';
import { 
    Music, Search, LogOut, Play, Pause, SkipBack, SkipForward, 
    Shuffle, Repeat, Download, Volume2, Flame, Clock, Lock, Mail, User
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';

const mockAlbums = [
    { id: 1, title: 'Neon Nights', artist: 'Synthwave Masters', cover: 'https://images.unsplash.com/photo-1614149162883-504ce4d13909?q=80&w=200&auto=format&fit=crop' },
    { id: 2, title: 'Acoustic Soul', artist: 'Jane Doe', cover: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?q=80&w=200&auto=format&fit=crop' },
    { id: 3, title: 'Rainy Lo-Fi', artist: 'Chillhop Records', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=200&auto=format&fit=crop' },
    { id: 4, title: 'Future Pop', artist: 'The Novas', cover: 'https://images.unsplash.com/photo-1614149162883-504ce4d13909?q=80&w=200&auto=format&fit=crop' }
];

const mockSongs = [
    { id: 1, title: 'Midnight Cruise', artist: 'Synthwave Masters', album: 'Neon Nights', cover: 'https://images.unsplash.com/photo-1614149162883-504ce4d13909?q=80&w=200&auto=format&fit=crop', duration: '3:45', file: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
    { id: 2, title: 'Morning Coffee', artist: 'Chillhop Records', album: 'Rainy Lo-Fi', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=200&auto=format&fit=crop', duration: '2:30', file: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
    { id: 3, title: 'Sweet Melody', artist: 'Jane Doe', album: 'Acoustic Soul', cover: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?q=80&w=200&auto=format&fit=crop', duration: '4:15', file: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
    { id: 4, title: 'Galaxy Bounce', artist: 'The Novas', album: 'Future Pop', cover: 'https://images.unsplash.com/photo-1614149162883-504ce4d13909?q=80&w=200&auto=format&fit=crop', duration: '3:10', file: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
    { id: 5, title: 'City Lights', artist: 'Synthwave Masters', album: 'Neon Nights', cover: 'https://images.unsplash.com/photo-1614149162883-504ce4d13909?q=80&w=200&auto=format&fit=crop', duration: '4:02', file: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
];

export default function MelodiousApp() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [authTab, setAuthTab] = useState('login'); // 'login' or 'register'
    const [currentUser, setCurrentUser] = useState(null);
    const [authError, setAuthError] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                setCurrentUser(user.displayName || user.email.split('@')[0]);
                setIsLoggedIn(true);
            } else {
                if (currentUser !== 'Guest') {
                    setCurrentUser(null);
                    setIsLoggedIn(false);
                }
            }
        });
        return () => unsubscribe();
    }, [currentUser]);

    // Audio State
    const [currentTrackIndex, setCurrentTrackIndex] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isShuffle, setIsShuffle] = useState(false);
    const [isRepeat, setIsRepeat] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [volume, setVolume] = useState(0.7);
    const [searchQuery, setSearchQuery] = useState('');

    const [albums, setAlbums] = useState(mockAlbums);
    const [songs, setSongs] = useState(mockSongs);
    const originalSongs = useRef([]);

    useEffect(() => {
        if (!isLoggedIn) return;
        
        async function fetchSpotify() {
            try {
                const res = await fetch('/api/spotify');
                if(!res.ok) return;
                const spotifyAlbums = await res.json();
                
                // Keep the original fallback URLs for playback since Spotify doesn't return full MP3 tracks
                const sampleFiles = [
                    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
                    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
                    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
                    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
                ];
                
                setAlbums(spotifyAlbums);
                
                // Map the new albums to the songs array so the entire UI updates
                const mappedSongs = spotifyAlbums.map((album, idx) => ({
                    id: album.id || (idx + 100),
                    title: album.title + " (Top Track)",
                    artist: album.artist,
                    album: album.title,
                    cover: album.cover,
                    duration: '3:00', // approximated 
                    file: sampleFiles[idx % sampleFiles.length]
                }));
                
                setSongs(mappedSongs);
                originalSongs.current = mappedSongs;
            } catch (error) {
                console.error("Failed fetching spotify data:", error);
            }
        }
        
        fetchSpotify();
    }, [isLoggedIn]);

    // Live search integration!
    useEffect(() => {
        if (!isLoggedIn) return;
        
        if (!searchQuery.trim()) {
            if (originalSongs.current.length > 0) {
                setSongs(originalSongs.current);
            }
            return;
        }

        const timeoutId = setTimeout(async () => {
            try {
                const res = await fetch(`/api/spotify/search?q=${encodeURIComponent(searchQuery)}`);
                if (res.ok) {
                    const data = await res.json();
                    setSongs(data);
                }
            } catch (e) {
                console.error("Spotify Search failed:", e);
            }
        }, 600); // 600ms debounce
        
        return () => clearTimeout(timeoutId);
    }, [searchQuery, isLoggedIn]);

    const audioRef = useRef(null);

    const currentTrack = currentTrackIndex !== null ? songs[currentTrackIndex] : null;

    useEffect(() => {
        if (audioRef.current && currentTrack) {
            audioRef.current.src = currentTrack.file;
            if (isPlaying) {
                audioRef.current.play().catch(e => console.log("Playback error:", e));
            }
        }
    }, [currentTrackIndex]);

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = volume;
            audioRef.current.loop = isRepeat;
        }
    }, [volume, isRepeat]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setAuthError('');
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (error) {
            setAuthError(error.message);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setAuthError('');
        try {
            await createUserWithEmailAndPassword(auth, email, password);
            // Firebase limits raw displayName settings on immediate register, so we simulate it here cleanly
            setCurrentUser(name || email.split('@')[0]);
        } catch (error) {
            setAuthError(error.message);
        }
    };

    const handleLogout = async () => {
        if (currentUser === 'Guest') {
            setCurrentUser(null);
            setIsLoggedIn(false);
            setIsPlaying(false);
            if(audioRef.current) audioRef.current.pause();
            return;
        }
        await signOut(auth);
        setIsPlaying(false);
        if(audioRef.current) audioRef.current.pause();
    };

    const handlePlayPause = () => {
        if (currentTrackIndex === null && songs.length > 0) {
            setCurrentTrackIndex(0);
            setIsPlaying(true);
            return;
        }
        
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
        setIsPlaying(!isPlaying);
    };

    const handleNext = () => {
        if(songs.length === 0) return;
        if (isShuffle) {
            let rand;
            do { rand = Math.floor(Math.random() * songs.length); } while (rand === currentTrackIndex && songs.length > 1);
            setCurrentTrackIndex(rand);
        } else {
            setCurrentTrackIndex((prev) => (prev + 1) % songs.length);
        }
        setIsPlaying(true);
    };

    const handlePrev = () => {
        if(songs.length === 0) return;
        setCurrentTrackIndex((prev) => (prev - 1 + songs.length) % songs.length);
        setIsPlaying(true);
    };

    const handleTimeUpdate = () => {
        if (!audioRef.current) return;
        const current = audioRef.current.currentTime;
        const total = audioRef.current.duration;
        setCurrentTime(current);
        setDuration(total || 0);
        setProgress(total ? (current / total) * 100 : 0);
    };

    const handleProgressClick = (e) => {
        if (!audioRef.current || !duration) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const width = rect.width;
        const newTime = (clickX / width) * duration;
        audioRef.current.currentTime = newTime;
    };

    const handleVolumeClick = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
        setVolume(clickX / rect.width);
    };

    const handleEnded = () => {
        if (!isRepeat) {
            handleNext();
        }
    };

    const formatTime = (seconds) => {
        if(isNaN(seconds)) return "0:00";
        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60);
        return min + ":" + (sec < 10 ? '0' : '') + sec;
    };

    const handleDownload = () => {
        if(!currentTrack) return;
        const a = document.createElement('a');
        a.href = currentTrack.file;
        a.download = currentTrack.title + ".mp3";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const filteredSongs = songs;

    if (!isLoggedIn) {
        return (
            <main id="auth-view" className="view active">
                <div className="auth-card">
                    <div className="logo-large">
                        <Music size={40} className="text-primary" style={{ color: "var(--primary-color)" }} />
                        <h1>Melodious</h1>
                    </div>
                    <p className="subtitle">Feel the music.</p>
                    
                    <div className="auth-tabs">
                        <button 
                            className={"tab-btn " + (authTab === 'login' ? 'active' : '')} 
                            onClick={() => setAuthTab('login')}
                        >Login</button>
                        <button 
                            className={"tab-btn " + (authTab === 'register' ? 'active' : '')}
                            onClick={() => setAuthTab('register')}
                        >Register</button>
                    </div>
                    
                    {authError && <p style={{ color: '#ff4b2b', marginBottom: '1rem', fontSize: '0.9rem' }}>{authError}</p>}
                    
                    {authTab === 'login' ? (
                        <form className="auth-form active" onSubmit={handleLogin}>
                            <div className="input-group">
                                <Mail size={20} />
                                <input type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} required />
                            </div>
                            <div className="input-group">
                                <Lock size={20} />
                                <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
                            </div>
                            <button type="submit" className="btn-primary">Sign In</button>
                        </form>
    
                    ) : (
                        <form className="auth-form active" onSubmit={handleRegister}>
                            <div className="input-group">
                                <User size={20} />
                                <input type="text" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} required />
                            </div>
                            <div className="input-group">
                                <Mail size={20} />
                                <input type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} required />
                            </div>
                            <div className="input-group">
                                <Lock size={20} />
                                <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
                            </div>
                            <button type="submit" className="btn-primary">Create Account</button>
                        </form>
                    )}
                    
                    <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                        <button 
                            onClick={(e) => { e.preventDefault(); setCurrentUser('Guest'); setIsLoggedIn(true); }}
                            style={{ 
                                background: 'transparent', 
                                border: 'none', 
                                color: 'var(--text-secondary)', 
                                cursor: 'pointer', 
                                fontSize: '0.9rem',
                                transition: 'color 0.3s ease'
                            }}
                            onMouseOver={(e) => e.target.style.color = '#fff'}
                            onMouseOut={(e) => e.target.style.color = 'var(--text-secondary)'}
                        >
                            Skip & continue as guest &rarr;
                        </button>
                    </div>
                </div>
                
                <div className="auth-background">
                    <div className="gradient-sphere blob-1"></div>
                    <div className="gradient-sphere blob-2"></div>
                    <div className="glass-overlay"></div>
                </div>
            </main>
        );
    }

    return (
        <main id="main-view" className="view active">
            <header className="navbar">
                <div className="brand">
                    <Music size={32} />
                    <h2>Melodious</h2>
                </div>
                <div className="search-container">
                    <Search size={20} />
                    <input 
                        type="text" 
                        placeholder="Search for songs, artists, albums..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="user-menu">
                    <div className="avatar">
                        {currentUser ? currentUser.substring(0, 2).toUpperCase() : 'US'}
                    </div>
                    <button onClick={handleLogout} className="btn-outline" title="Log out">
                        <LogOut size={20} />
                    </button>
                </div>
            </header>

            <div className="content-scroll">
                <section className="trending-section">
                    <h3 className="section-title">Trending Albums <Flame style={{ color: "var(--primary-color)" }} /></h3>
                    <div className="album-grid">
                        {albums.map((album) => (
                            <div 
                                key={album.id} 
                                className="album-card"
                            >
                                <div className="album-art-wrap">
                                    <img src={album.cover} alt={album.title} />
                                    <button 
                                        className="album-play-btn"
                                        onClick={() => {
                                            const idx = songs.findIndex(s => s.album === album.title);
                                            if(idx !== -1) {
                                                setCurrentTrackIndex(idx);
                                                setIsPlaying(true);
                                            }
                                        }}
                                    >
                                        <Play fill="currentColor" size={20}/>
                                    </button>
                                </div>
                                <div className="album-info">
                                    <h4>{album.title}</h4>
                                    <p>{album.artist}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="playlist-section">
                    <h3 className="section-title">Your Playlist</h3>
                    <div className="song-list-header">
                        <span>#</span>
                        <span>Title</span>
                        <span>Album</span>
                        <span><Clock size={16} /></span>
                    </div>
                    <div className="song-list">
                        {filteredSongs.map((song, idx) => {
                            const originalIdx = songs.findIndex(s => s.id === song.id);
                            const isPlayingThis = currentTrackIndex === originalIdx;
                            
                            return (
                                <div 
                                    key={song.id} 
                                    className={"song-item " + (isPlayingThis ? 'playing' : '')}
                                    onClick={() => {
                                        setCurrentTrackIndex(originalIdx);
                                        setIsPlaying(true);
                                    }}
                                >
                                    <div className="song-number">{idx + 1}</div>
                                    <div className="playing-gif"><Volume2 size={20} /></div>
                                    
                                    <div className="song-title-col">
                                        <img src={song.cover} alt={song.title} className="song-thumb" />
                                        <div>
                                            <h4>{song.title}</h4>
                                            <p>{song.artist}</p>
                                        </div>
                                    </div>
                                    
                                    <div className="song-album">{song.album}</div>
                                    <div className="song-duration">{song.duration}</div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>

            <div className="player-bar">
                <div className="now-playing">
                    {currentTrack ? (
                        <>
                            <img src={currentTrack.cover} alt={currentTrack.title} />
                            <div className="track-info">
                                <h4>{currentTrack.title}</h4>
                                <p>{currentTrack.artist}</p>
                            </div>
                        </>
                    ) : (
                        <>
                            <div style={{ width: 60, height: 60, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8 }}></div>
                            <div className="track-info">
                                <h4>Select a song</h4>
                                <p>Unknown Artist</p>
                            </div>
                        </>
                    )}
                </div>

                <div className="player-controls">
                    <div className="buttons">
                        <button 
                            className={"ctrl-btn " + (isShuffle ? 'active' : '')}
                            onClick={() => setIsShuffle(!isShuffle)}
                        ><Shuffle size={20} /></button>
                        <button className="ctrl-btn" onClick={handlePrev}><SkipBack fill="currentColor" size={20} /></button>
                        <button className="ctrl-btn play-btn" onClick={handlePlayPause}>
                            {isPlaying ? <Pause fill="currentColor" size={20} /> : <Play fill="currentColor" size={20} />}
                        </button>
                        <button className="ctrl-btn" onClick={handleNext}><SkipForward fill="currentColor" size={20} /></button>
                        <button 
                            className={"ctrl-btn " + (isRepeat ? 'active' : '')}
                            onClick={() => setIsRepeat(!isRepeat)}
                        ><Repeat size={20} /></button>
                    </div>
                    <div className="progress-container">
                        <span className="time-stamp">{formatTime(currentTime)}</span>
                        <div className="progress-bar-wrapper" onClick={handleProgressClick}>
                            <div className="progress-bar">
                                <div className="progress-thumb" style={{ width: String(progress) + '%' }}></div>
                            </div>
                        </div>
                        <span className="time-stamp">{formatTime(duration)}</span>
                    </div>
                </div>

                <div className="player-extras">
                    <button className="ctrl-btn" title="Download Song" onClick={handleDownload}><Download size={20} /></button>
                    <Volume2 size={20} className="volume-icon" />
                    <div className="volume-slider-wrapper" onClick={handleVolumeClick}>
                        <div className="volume-bar">
                            <div className="volume-thumb" style={{ width: String(volume * 100) + '%' }}></div>
                        </div>
                    </div>
                </div>
            </div>

            <audio 
                ref={audioRef}
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleEnded}
            ></audio>
        </main>
    );
}
