'use client';

import React, { useState, useRef, useCallback } from 'react';
import { useLanyard } from '@/lib/use-lanyard';
import { DEFAULT_DISCORD_USER_ID } from '@/lib/discord-config';

interface DiscordProfileProps {
  userId?: string;
}

function DiscordProfileSkeleton() {
  return (
    <div className="flex items-center gap-2 px-3 h-9 rounded-full bg-black/60 border border-white/10 w-36 sm:w-44">
      <div className="w-6 h-6 rounded-full bg-white/10 skeleton-shimmer shrink-0" />
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <div className="w-14 h-2.5 rounded bg-white/10 skeleton-shimmer" />
        <div className="w-16 h-2 rounded bg-white/10 skeleton-shimmer" />
      </div>
    </div>
  );
}

function getActivityImageUrl(activity: { id: string; assets?: { large_image?: string } }): string | null {
  const img = activity.assets?.large_image;
  if (!img) return null;
  if (img.startsWith('mp:external/')) {
    return `https://media.discordapp.net/external/${img.slice('mp:external/'.length)}`;
  }
  return `https://cdn.discordapp.com/app-assets/${activity.id}/${img}.png`;
}

export default function DiscordProfile({ userId = DEFAULT_DISCORD_USER_ID }: DiscordProfileProps) {
  const { data, loading } = useLanyard(userId);
  const [showDetails, setShowDetails] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setShowDetails(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    hideTimer.current = setTimeout(() => setShowDetails(false), 120);
  }, []);

  if (loading || !data) return <DiscordProfileSkeleton />;

  const user   = data.discord_user;
  const status = data.discord_status || 'offline';

  const spotify             = data.listening_to_spotify ? data.spotify : null;
  const nonCustomActivities = data.activities?.filter((a) => a.type !== 4) || [];
  const customStatus        = data.activities?.find((a) => a.type === 4);
  const primaryActivity     = nonCustomActivities[0];

  const avatarUrl = user?.avatar
    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=80`
    : 'https://cdn.discordapp.com/embed/avatars/0.png';

  const statusColor = { online: '#22c55e', idle: '#eab308', dnd: '#ef4444', offline: '#71717a' }[status];
  const statusLabel = { online: 'Online', idle: 'Idle', dnd: 'Do Not Disturb', offline: 'Offline' }[status];

  // Pill brief
  let briefText   = statusLabel;
  let briefIcon   = '●';
  let briefAccent = statusColor;

  if (spotify) {
    briefIcon   = '♫';
    briefAccent = '#1db954';
    briefText   = `${spotify.song} — ${spotify.artist}`;
  } else if (primaryActivity) {
    const isVSCode =
      primaryActivity.name.toLowerCase().includes('visual studio code') ||
      primaryActivity.name.toLowerCase().includes('code');
    briefIcon = isVSCode ? '💻' : '🎮';
    briefText = primaryActivity.details
      ? `${primaryActivity.name} · ${primaryActivity.details}`
      : primaryActivity.name;
  } else if (customStatus?.state) {
    briefIcon = '💭';
    briefText = customStatus.state;
  }

  // Popover cover
  let coverUrl: string | null = null;
  let coverLabel  = '';
  let coverAccent = statusColor;
  let coverLine1  = '';
  let coverLine2  = '';

  if (spotify) {
    coverUrl    = spotify.album_art_url;
    coverLabel  = 'SPOTIFY';
    coverAccent = '#1db954';
    coverLine1  = spotify.song;
    coverLine2  = `${spotify.artist} · ${spotify.album}`;
  } else if (primaryActivity) {
    coverUrl = getActivityImageUrl(primaryActivity);
    const isVSCode =
      primaryActivity.name.toLowerCase().includes('visual studio code') ||
      primaryActivity.name.toLowerCase().includes('code');
    coverLabel  = isVSCode ? 'CODING' : 'PLAYING';
    coverAccent = isVSCode ? '#007acc' : '#7289da';
    coverLine1  = primaryActivity.name;
    coverLine2  = [primaryActivity.details, primaryActivity.state].filter(Boolean).join(' · ');
  } else if (customStatus?.state) {
    coverLabel = 'STATUS';
    coverLine1 = customStatus.state;
  }

  // Clamp display name — Discord names can be long Unicode; show max ~12 chars in pill
  const rawName  = user?.global_name || user?.display_name || user?.username || 'Mando';
  // If name is long use username as fallback for the pill
  const pillName = rawName.length > 14 ? (user?.username || rawName).slice(0, 14) : rawName;

  return (
    <div className="relative" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>

      {/* ── Fixed-height pill ── */}
      <button
        className="flex items-center gap-2 px-3 h-9 rounded-full bg-black/60 border border-[var(--text-dim)] hover:border-[var(--accent)] backdrop-blur-md transition-all duration-200 group cursor-pointer text-left"
        aria-label="Discord Status"
        aria-expanded={showDetails}
      >
        {/* Avatar + dot */}
        <div className="relative w-6 h-6 shrink-0">
          <img
            src={avatarUrl}
            alt={rawName}
            className="w-full h-full rounded-full object-cover bg-neutral-900"
          />
          <span
            className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0d0d0d]"
            style={{ backgroundColor: statusColor }}
          />
        </div>

        {/* Name + activity — fixed width so pill never grows */}
        <div className="flex flex-col text-xs font-mono w-[90px] sm:w-[110px]">
          <span className="text-white font-semibold leading-none group-hover:text-[var(--accent)] transition-colors truncate">
            {pillName}
          </span>
          <div className="flex items-center gap-1 mt-0.5">
            <span className="text-[10px] shrink-0" style={{ color: briefAccent }}>{briefIcon}</span>
            <span className="text-[10px] text-[var(--text-dim)] truncate">{briefText}</span>
          </div>
        </div>
      </button>

      {/* ── Popover ── */}
      {showDetails && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-[#111113]/95 border border-white/10 rounded-2xl shadow-2xl backdrop-blur-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">

          {/* Cover / accent bar */}
          {coverUrl ? (
            <div className="relative h-24 w-full overflow-hidden">
              <img src={coverUrl} alt={coverLine1} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111113] via-[#111113]/40 to-transparent" />
              <span
                className="absolute bottom-2 left-3 text-[9px] font-bold tracking-widest px-1.5 py-0.5 rounded"
                style={{ color: coverAccent, backgroundColor: `${coverAccent}20`, border: `1px solid ${coverAccent}40` }}
              >
                {coverLabel}
              </span>
            </div>
          ) : (
            <div className="h-1 w-full" style={{ backgroundColor: statusColor }} />
          )}

          {/* Profile row */}
          <div className="flex items-center gap-3 px-4 pt-3 pb-2">
            <div className="relative w-10 h-10 shrink-0">
              <img
                src={avatarUrl}
                alt={rawName}
                className="w-full h-full rounded-full object-cover bg-neutral-900 border border-white/10"
              />
              <span
                className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#111113]"
                style={{ backgroundColor: statusColor }}
              />
            </div>
            <div className="min-w-0 flex-1">
              {/* Full name allowed to wrap here — popover is wide enough */}
              <p className="text-sm font-bold text-white font-mono leading-tight break-words">{rawName}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: statusColor }} />
                <span className="text-[10px] text-[var(--text-dim)] font-mono">{statusLabel}</span>
              </div>
            </div>
            <a
              href={`https://discord.com/users/${userId || DEFAULT_DISCORD_USER_ID}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-mono text-[var(--accent)] hover:underline shrink-0"
            >
              View ↗
            </a>
          </div>

          {/* Activity detail */}
          {(coverLine1 || coverLine2) && (
            <div className="px-4 pb-3">
              <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
                <p className="text-white text-[11px] font-semibold font-mono truncate">{coverLine1}</p>
                {coverLine2 && (
                  <p className="text-[var(--text-dim)] text-[10px] font-mono truncate mt-0.5">{coverLine2}</p>
                )}
              </div>
            </div>
          )}

          {!coverLine1 && !coverUrl && (
            <p className="px-4 pb-3 text-[10px] text-[var(--text-dim)] font-mono">No active presence</p>
          )}
        </div>
      )}
    </div>
  );
}
