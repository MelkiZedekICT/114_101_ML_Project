'use client';

import * as React from 'react';
import { UCI_24_SENSOR_ANGLES_DEG } from '@/core/dataset/types';
import type { ArenaDef, Pose, Segment, SimState } from '@/core/sim/types';
import { PALETTE } from '@/lib/tokens';

export interface CanvasRobotView {
  label: string;
  color: string;
  sim: SimState;
}

export interface SimCanvasProps {
  arena: ArenaDef;
  simState: SimState;
  runners?: readonly CanvasRobotView[];
  bodyRadius: number;
  maxRange: number;
  editMode: 'none' | 'draw-wall' | 'set-start';
  onAddWallSegment?: (seg: Segment) => void;
  onSetStartPose?: (pose: Pose) => void;
}

export function SimCanvas({
  arena,
  simState,
  runners,
  bodyRadius,
  maxRange,
  editMode,
  onAddWallSegment,
  onSetStartPose,
}: SimCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [draftStart, setDraftStart] = React.useState<{ x: number; y: number } | null>(null);
  const [cursorWorld, setCursorWorld] = React.useState<{ x: number; y: number } | null>(null);

  const transformRef = React.useRef({
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    arenaH: arena.height,
  });

  function screenToWorld(clientX: number, clientY: number): { x: number; y: number } | null {
    const el = canvasRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { scale, offsetX, offsetY, arenaH } = transformRef.current;
    if (scale <= 0) return null;
    const wx = (sx - offsetX) / scale;
    const wy = arenaH - (sy - offsetY) / scale;
    return {
      x: Math.round(wx * 20) / 20,
      y: Math.round(wy * 20) / 20,
    };
  }

  React.useEffect(() => {
    function draw() {
      const el = canvasRef.current;
      if (!el || !el.parentElement) return;
      const width = el.parentElement.clientWidth;
      const height = el.parentElement.clientHeight;
      if (width <= 0 || height <= 0) return;

      const dpr = window.devicePixelRatio || 1;
      el.width = Math.floor(width * dpr);
      el.height = Math.floor(height * dpr);
      el.style.width = `${width}px`;
      el.style.height = `${height}px`;

      const ctx = el.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, width, height);

      const pad = 34;
      const scale = Math.min((width - pad * 2) / arena.width, (height - pad * 2) / arena.height);
      const offsetX = (width - arena.width * scale) / 2;
      const offsetY = (height - arena.height * scale) / 2;
      transformRef.current = { scale, offsetX, offsetY, arenaH: arena.height };

      const toSX = (wx: number) => offsetX + wx * scale;
      const toSY = (wy: number) => offsetY + (arena.height - wy) * scale;

      // 1m grid
      ctx.strokeStyle = PALETTE.chartGrid;
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= arena.width + 0.001; gx += 1) {
        ctx.beginPath();
        ctx.moveTo(toSX(gx), toSY(0));
        ctx.lineTo(toSX(gx), toSY(arena.height));
        ctx.stroke();
      }
      for (let gy = 0; gy <= arena.height + 0.001; gy += 1) {
        ctx.beginPath();
        ctx.moveTo(toSX(0), toSY(gy));
        ctx.lineTo(toSX(arena.width), toSY(gy));
        ctx.stroke();
      }

      const activeRunners =
        runners && runners.length > 0
          ? runners
          : [{ label: 'Robot', color: PALETTE.text, sim: simState }];

      // Draw each robot trail
      for (const r of activeRunners) {
        const trail = r.sim.trail;
        if (trail.length > 1) {
          for (let i = 1; i < trail.length; i += 1) {
            const prev = trail[i - 1]!;
            const cur = trail[i]!;
            const alpha = 0.08 + (i / trail.length) * 0.45;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = r.color;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(toSX(prev.x), toSY(prev.y));
            ctx.lineTo(toSX(cur.x), toSY(cur.y));
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // 24 thin grayscale rays for the primary robot
      const primarySim = activeRunners[0]!.sim;
      const prx = toSX(primarySim.pose.x);
      const pry = toSY(primarySim.pose.y);
      for (let i = 0; i < 24; i += 1) {
        const dist = primarySim.raw24[i] ?? maxRange;
        const angle = primarySim.pose.theta + (UCI_24_SENSOR_ANGLES_DEG[i]! * Math.PI) / 180;
        const hx = toSX(primarySim.pose.x + Math.cos(angle) * dist);
        const hy = toSY(primarySim.pose.y + Math.sin(angle) * dist);
        const prox = 1 - Math.min(1, dist / maxRange);
        const alpha = 0.1 + prox * 0.65;
        ctx.strokeStyle = `rgba(250, 250, 250, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(prx, pry);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.fillStyle = `rgba(250, 250, 250, ${Math.min(0.95, alpha + 0.15).toFixed(3)})`;
        ctx.fillRect(hx - 1, hy - 1, 2, 2);
      }

      // 1.5px white arena walls
      ctx.strokeStyle = PALETTE.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const seg of arena.walls) {
        ctx.moveTo(toSX(seg.x1), toSY(seg.y1));
        ctx.lineTo(toSX(seg.x2), toSY(seg.y2));
      }
      ctx.stroke();

      // Start marker
      const sxStart = toSX(arena.startPose.x);
      const syStart = toSY(arena.startPose.y);
      ctx.strokeStyle = PALETTE.textDim;
      ctx.lineWidth = 1;
      ctx.strokeRect(sxStart - 8, syStart - 8, 16, 16);
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = '9px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText('START', sxStart - 13, syStart - 12);

      // End / Goal zone marker for maze navigation
      if (arena.goalZone) {
        const gx = toSX(arena.goalZone.x);
        const gy = toSY(arena.goalZone.y);
        const gr = Math.max(10, arena.goalZone.radius * scale);
        ctx.save();
        ctx.strokeStyle = PALETTE.ok;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = PALETTE.ok;
        ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText('GOAL', gx - 13, gy + 3);
        ctx.restore();
      }

      // Draft wall in A6 edit mode
      if (editMode === 'draw-wall' && draftStart && cursorWorld) {
        ctx.strokeStyle = PALETTE.warn;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(toSX(draftStart.x), toSY(draftStart.y));
        ctx.lineTo(toSX(cursorWorld.x), toSY(cursorWorld.y));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw robots (reverse order so primary robot is crispest on top)
      const rPx = Math.max(4, bodyRadius * scale);
      for (let i = activeRunners.length - 1; i >= 0; i -= 1) {
        const r = activeRunners[i]!;
        const s = r.sim;
        const rx = toSX(s.pose.x);
        const ry = toSY(s.pose.y);

        ctx.fillStyle = PALETTE.bg;
        ctx.beginPath();
        ctx.arc(rx, ry, rPx, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = s.status === 'crashed' ? PALETTE.bad : r.color;
        ctx.lineWidth = i === 0 ? 1.5 : 1.25;
        ctx.beginPath();
        ctx.arc(rx, ry, rPx, 0, Math.PI * 2);
        ctx.stroke();

        const hx = toSX(s.pose.x + Math.cos(s.pose.theta) * bodyRadius);
        const hy = toSY(s.pose.y + Math.sin(s.pose.theta) * bodyRadius);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        if (activeRunners.length > 1) {
          ctx.fillStyle = r.color;
          ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
          ctx.fillText(r.label.slice(0, 14), rx + rPx + 4, ry - 4);
        }

        if (s.crashPose) {
          const cxp = toSX(s.crashPose.x);
          const cyp = toSY(s.crashPose.y);
          ctx.strokeStyle = PALETTE.bad;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cxp - 6, cyp - 6);
          ctx.lineTo(cxp + 6, cyp + 6);
          ctx.moveTo(cxp + 6, cyp - 6);
          ctx.lineTo(cxp - 6, cyp + 6);
          ctx.stroke();
        }
      }

      // Corner HUD line
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(
        `${arena.name.toUpperCase()} · ${arena.width.toFixed(1)}m x ${arena.height.toFixed(1)}m · TICK ${primarySim.tick}`,
        offsetX,
        offsetY - 10,
      );
      ctx.fillText(
        `POSE (${primarySim.pose.x.toFixed(2)}, ${primarySim.pose.y.toFixed(2)}) · THETA ${primarySim.pose.theta.toFixed(2)} rad`,
        offsetX,
        offsetY + arena.height * scale + 18,
      );

      ctx.restore();
    }

    draw();
    const ro = new ResizeObserver(draw);
    if (canvasRef.current?.parentElement) {
      ro.observe(canvasRef.current.parentElement);
    }
    return () => ro.disconnect();
  }, [arena, simState, runners, bodyRadius, maxRange, editMode, draftStart, cursorWorld]);

  return (
    <div className="relative h-full min-h-[340px] w-full bg-[var(--bg)]">
      <canvas
        ref={canvasRef}
        aria-label="2D deterministic robot simulator arena canvas"
        onClick={(e) => {
          const pt = screenToWorld(e.clientX, e.clientY);
          if (!pt) return;
          if (editMode === 'set-start' && onSetStartPose) {
            onSetStartPose({ x: pt.x, y: pt.y, theta: simState.pose.theta });
          } else if (editMode === 'draw-wall' && onAddWallSegment) {
            if (!draftStart) {
              setDraftStart(pt);
            } else {
              if (Math.hypot(pt.x - draftStart.x, pt.y - draftStart.y) > 0.05) {
                onAddWallSegment({
                  x1: draftStart.x,
                  y1: draftStart.y,
                  x2: pt.x,
                  y2: pt.y,
                });
              }
              setDraftStart(null);
            }
          }
        }}
        onMouseMove={(e) => {
          if (editMode !== 'draw-wall' || !draftStart) return;
          setCursorWorld(screenToWorld(e.clientX, e.clientY));
        }}
        className={`block h-full w-full ${editMode !== 'none' ? 'cursor-crosshair' : ''}`}
      />
    </div>
  );
}
