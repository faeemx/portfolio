'use client';

import React, { useState } from 'react';
import { useLanyard } from '@/lib/use-lanyard';
import { DEFAULT_DISCORD_USER_ID } from '@/lib/discord-config';

function getActivityImageUrl(activity: { id: string; assets?: { large_image?: string } }): string | null {
  const img = activity.assets?.large_image;
  if (!img) return null;
  if (img.startsWith('mp:external/')) {
    return `https://media.discordapp.net/external/${img.slice('mp:external/'.length)}`;
  }
  return `https://cdn.discordapp.com/app-assets/${activity.id}/${img}.png`;
}

function DiscordSkeleton() {
  return (
    <div className="flex flex-col items-center gap-3 font-mono text-xs">
      <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-white/5 border-2 border-white/10 skeleton-shimmer" />
      <div className="w-36 h-5 rounded-full bg-white/5 border border-white/10 skeleton-shimmer" />
    </div>
  );
}

function VinylGrooves() {
  const grooves: number[] = [];
  // grooves only in the outer ring — stop before the label area (label radius ≈ 40 at 10% inset)
  for (let r = 48; r >= 41; r -= 1.4) grooves.push(r);
  return (
    <svg
      className="absolute inset-0 w-full h-full rounded-full pointer-events-none"
      viewBox="0 0 100 100"
    >
      {grooves.map((r, i) => (
        <circle
          key={i}
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.35)'}
          strokeWidth="0.7"
        />
      ))}
      {/* glare arc */}
      <path
        d="M 20 24 A 38 38 0 0 1 60 10"
        fill="none"
        stroke="rgba(255,255,255,0.07)"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function DiscordHeroCard() {
  const { data, loading } = useLanyard(DEFAULT_DISCORD_USER_ID);
  const [hovered, setHovered] = useState(false);

  if (loading || !data) return <DiscordSkeleton />;

  const user     = data.discord_user;
  const status   = data.discord_status || 'offline';
  const isOnline = status !== 'offline';

  const spotify            = data.listening_to_spotify ? data.spotify : null;
  const nonCustomActivities = data.activities?.filter((a) => a.type !== 4) || [];
  const customStatus       = data.activities?.find((a) => a.type === 4);
  const primaryActivity    = nonCustomActivities[0];

  const avatarUrl = user?.avatar
    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=256`
    : 'https://cdn.discordapp.com/embed/avatars/0.png';

  const statusColor = { online: '#22c55e', idle: '#eab308', dnd: '#ef4444', offline: '#71717a' }[status];

  // Activity info for the pill
  let activityText = '';
  let activityIcon = '●';
  let accentColor  = statusColor;
  let coverUrl: string | null = null;

  if (spotify) {
    coverUrl     = spotify.album_art_url;
    activityIcon = '♫';
    accentColor  = '#1db954';
    activityText = `${spotify.song} — ${spotify.artist}`;
  } else if (primaryActivity) {
    coverUrl = getActivityImageUrl(primaryActivity);
    const isVSCode =
      primaryActivity.name.toLowerCase().includes('visual studio code') ||
      primaryActivity.name.toLowerCase().includes('code');
    activityIcon = isVSCode ? '💻' : '🎮';
    accentColor  = isVSCode ? '#007acc' : '#7289da';
    activityText = primaryActivity.details
      ? `${primaryActivity.name} · ${primaryActivity.details}`
      : primaryActivity.name;
  } else if (customStatus?.state) {
    activityIcon = '💭';
    activityText = customStatus.state;
  } else {
    activityText = isOnline ? 'Online on Discord' : 'Offline';
  }

  const isPlaying = !!(spotify || primaryActivity);

  return (
    <div className="flex flex-col items-center gap-3 font-mono text-xs fade-in-presence">

      <a
        href="https://discord.com/users/1409447267290714222"
        target="_blank"
        rel="noopener noreferrer"
        className="relative block"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        title="Open Discord Profile"
      >
        {isPlaying ? (
          /* ── VINYL MODE ── */
          <div
            className={`relative w-36 h-36 sm:w-44 sm:h-44 rounded-full vinyl-spin`}
            style={{
              background: 'radial-gradient(circle at 40% 35%, #2a2a2a 0%, #111 55%, #0a0a0a 100%)',
              boxShadow: `0 0 0 2px #333, 0 8px 48px rgba(0,0,0,0.9), 0 0 36px ${accentColor}35`,
            }}
          >
            <VinylGrooves />

            {/* Label circle */}
            <div
              className="absolute rounded-full overflow-hidden"
              style={{
                inset: '10%',
                boxShadow: 'inset 0 0 10px rgba(0,0,0,0.7), 0 0 0 2px rgba(255,255,255,0.1)',
              }}
            >
              {/* Avatar */}
              <img
                src={avatarUrl}
                alt={user?.global_name || 'Mando'}
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
                style={{ opacity: hovered && coverUrl ? 0 : 1 }}
              />
              {/* Cover (hover) */}
              {coverUrl && (
                <img
                  src={coverUrl}
                  alt="cover"
                  className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
                  style={{ opacity: hovered ? 1 : 0 }}
                />
              )}
              {/* Spindle hole */}
              <div
                className="absolute rounded-full"
                style={{
                  inset: '43%',
                  background: 'radial-gradient(circle, #222, #000)',
                  border: '1px solid rgba(0,0,0,0.5)',
                }}
              />
            </div>
          </div>
        ) : (
          /* ── NORMAL AVATAR MODE ── */
          <div className="relative w-36 h-36 sm:w-44 sm:h-44">
            <img
              src={avatarUrl}
              alt={user?.global_name || 'Mando'}
              className="w-full h-full rounded-full object-cover bg-neutral-900 border-2 border-white/15 shadow-[0_4px_40px_rgba(0,0,0,0.7)] hover:border-[var(--accent)] hover:shadow-[0_0_30px_rgba(34,197,94,0.2)] hover:scale-105 transition-all duration-300"
            />
          </div>
        )}

        {/* Status dot — always outside so it doesn't spin */}
        <span
          className="absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 w-5 h-5 sm:w-6 sm:h-6 rounded-full border-[3px] border-[#0d0d0d] shadow-md flex items-center justify-center z-10"
          style={{ backgroundColor: statusColor }}
        >
          {isOnline && (
            <span
              className="w-full h-full rounded-full animate-ping opacity-60"
              style={{ backgroundColor: statusColor }}
            />
          )}
        </span>

        {/* Hover hint when in vinyl mode */}
        {isPlaying && coverUrl && (
          <span
            className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] tracking-widest font-bold transition-opacity duration-300 pointer-events-none"
            style={{ color: accentColor, opacity: hovered ? 1 : 0 }}
          >
            {spotify ? '♫ ALBUM ART' : '🎮 COVER'}
          </span>
        )}
      </a>

      {/* Activity pill */}
      <div
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 border border-white/10 backdrop-blur-md max-w-[220px] sm:max-w-[260px] shadow-sm"
      >
        <span style={{ color: accentColor }} className="text-[11px] shrink-0">{activityIcon}</span>
        <span className="truncate text-[var(--text-dim)] text-[11px]">{activityText}</span>
      </div>
    </div>
  );
}
