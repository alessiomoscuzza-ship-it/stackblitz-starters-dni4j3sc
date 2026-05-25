import React, { useRef, useEffect, useState } from 'react';
import type { ShadingObstacle } from '../services/shadingService';
import { getObstacleTypeLabel } from '../services/shadingService';

interface Shading3DViewerProps {
  obstacles: ShadingObstacle[];
  latitude: number;
  panelAzimuth: number;
  month: number;
  hour: number;
}

const DIRECTION_DEGREES: Record<string, number> = {
  'N': 0, 'NE': 45, 'E': 90, 'SE': 135,
  'S': 180, 'SW': 225, 'W': 270, 'NW': 315
};

const Shading3DViewer: React.FC<Shading3DViewerProps> = ({
  obstacles,
  latitude,
  panelAzimuth,
  month,
  hour
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rotation, setRotation] = useState(0);
  const [tilt, setTilt] = useState(45);
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });

  const calculateSolarPosition = (m: number, h: number, lat: number) => {
    const dayOfYear = [15, 45, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349][m];
    const declination = 23.45 * Math.sin((360 / 365) * (dayOfYear - 81) * (Math.PI / 180));
    const hourAngle = (h - 12) * 15;

    const latRad = lat * (Math.PI / 180);
    const declRad = declination * (Math.PI / 180);
    const hourAngleRad = hourAngle * (Math.PI / 180);

    const elevationRad = Math.asin(
      Math.sin(latRad) * Math.sin(declRad) +
      Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad)
    );
    const elevation = (elevationRad * 180) / Math.PI;

    let azimuthRad = Math.acos(
      (Math.sin(declRad) - Math.sin(latRad) * Math.sin(elevationRad)) /
      (Math.cos(latRad) * Math.cos(elevationRad))
    );

    let azimuth = (azimuthRad * 180) / Math.PI;
    if (h > 12) azimuth = 360 - azimuth;

    return { azimuth, elevation: Math.max(0, elevation) };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.35;

    ctx.clearRect(0, 0, width, height);

    // Background gradient
    const bgGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius * 1.5);
    bgGradient.addColorStop(0, '#e3f2fd');
    bgGradient.addColorStop(1, '#bbdefb');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    // Calculate 3D projection parameters
    const rotRad = rotation * Math.PI / 180;
    const tiltRad = tilt * Math.PI / 180;

    // Draw base circle (ground plane)
    ctx.save();
    ctx.translate(centerX, centerY);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.3, radius * 1.1, radius * 0.2 * Math.cos(tiltRad), 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw cardinal directions
    const directions = [
      { label: 'N', angle: 0 },
      { label: 'E', angle: 90 },
      { label: 'S', angle: 180 },
      { label: 'W', angle: 270 }
    ];

    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#1976d2';
    directions.forEach(({ label, angle }) => {
      const adjustedAngle = (angle + rotation) * Math.PI / 180;
      const x = Math.sin(adjustedAngle) * radius * 1.2;
      const y = -Math.cos(adjustedAngle) * radius * 1.2 * Math.cos(tiltRad);
      ctx.fillText(label, x - 6, y + 5);
    });

    // Draw horizon circle (3D cylinder edge)
    ctx.strokeStyle = '#1976d2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * Math.cos(tiltRad), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Draw elevation grid lines
    ctx.strokeStyle = 'rgba(25, 118, 210, 0.2)';
    ctx.lineWidth = 1;
    for (let elev = 15; elev <= 75; elev += 15) {
      const r = radius * (1 - elev / 90);
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * Math.cos(tiltRad), 0, 0, Math.PI * 2);
      ctx.stroke();

      // Elevation label
      ctx.fillStyle = '#64b5f6';
      ctx.font = '10px sans-serif';
      ctx.fillText(`${elev}°`, r + 5, -5);
    }

    // Draw azimuth lines
    for (let az = 0; az < 360; az += 30) {
      const adjustedAngle = (az + rotation) * Math.PI / 180;
      const x = Math.sin(adjustedAngle) * radius;
      const y = -Math.cos(adjustedAngle) * radius * Math.cos(tiltRad);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    // Draw obstacles
    obstacles.forEach((obstacle, idx) => {
      const obstacleAzimuth = DIRECTION_DEGREES[obstacle.direction];
      const adjustedAngle = (obstacleAzimuth + rotation) * Math.PI / 180;

      // Calculate 3D position
      const elevAngle = obstacle.elevationAngle;
      const baseRadius = radius * (1 - elevAngle / 90);

      const x = Math.sin(adjustedAngle) * baseRadius;
      const y = -Math.cos(adjustedAngle) * baseRadius * Math.cos(tiltRad);
      const z = Math.cos(adjustedAngle); // Depth factor

      // Width in degrees
      const widthRad = obstacle.widthAngle * Math.PI / 180;
      const halfWidth = widthRad / 2;

      // Draw obstacle as a 3D wedge
      ctx.fillStyle = z > 0 ? 'rgba(255, 87, 34, 0.6)' : 'rgba(255, 87, 34, 0.3)';
      ctx.strokeStyle = z > 0 ? 'rgba(255, 87, 34, 0.9)' : 'rgba(255, 87, 34, 0.5)';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(0, 0);

      // Draw arc for obstacle width
      const startAngle = adjustedAngle - halfWidth;
      const endAngle = adjustedAngle + halfWidth;

      for (let a = startAngle; a <= endAngle; a += 0.1) {
        const px = Math.sin(a) * baseRadius;
        const py = -Math.cos(a) * baseRadius * Math.cos(tiltRad);
        ctx.lineTo(px, py);
      }

      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Draw vertical line showing height
      const horizonX = Math.sin(adjustedAngle) * radius;
      const horizonY = -Math.cos(adjustedAngle) * radius * Math.cos(tiltRad);

      ctx.strokeStyle = z > 0 ? 'rgba(255, 87, 34, 0.8)' : 'rgba(255, 87, 34, 0.4)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(horizonX, horizonY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      if (z > -0.3) {
        ctx.fillStyle = '#d84315';
        ctx.font = 'bold 11px sans-serif';
        const label = getObstacleTypeLabel(obstacle.type);
        const textWidth = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(x - textWidth / 2 - 4, y - 20, textWidth + 8, 16);
        ctx.fillStyle = '#d84315';
        ctx.fillText(label, x - textWidth / 2, y - 8);

        ctx.font = '9px sans-serif';
        ctx.fillStyle = '#666';
        const heightText = `${obstacle.elevationAngle.toFixed(0)}° (${obstacle.height.toFixed(1)}m)`;
        ctx.fillText(heightText, x - ctx.measureText(heightText).width / 2, y + 10);
      }
    });

    // Draw solar position
    const solar = calculateSolarPosition(month, hour, latitude);
    if (solar.elevation > 0) {
      const solarAdjustedAngle = (solar.azimuth + rotation) * Math.PI / 180;
      const solarRadius = radius * (1 - solar.elevation / 90);
      const solarX = Math.sin(solarAdjustedAngle) * solarRadius;
      const solarY = -Math.cos(solarAdjustedAngle) * solarRadius * Math.cos(tiltRad);
      const solarZ = Math.cos(solarAdjustedAngle);

      // Sun glow
      const sunGradient = ctx.createRadialGradient(solarX, solarY, 0, solarX, solarY, 30);
      sunGradient.addColorStop(0, 'rgba(255, 235, 59, 0.8)');
      sunGradient.addColorStop(0.5, 'rgba(255, 193, 7, 0.4)');
      sunGradient.addColorStop(1, 'rgba(255, 193, 7, 0)');
      ctx.fillStyle = sunGradient;
      ctx.beginPath();
      ctx.arc(solarX, solarY, 30, 0, Math.PI * 2);
      ctx.fill();

      // Sun
      const sunSize = 12 + solarZ * 3;
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(solarX, solarY, sunSize, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ff9800';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Sun rays
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.6)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const rayAngle = (i * Math.PI / 4);
        const rayLength = 18;
        ctx.beginPath();
        ctx.moveTo(
          solarX + Math.cos(rayAngle) * (sunSize + 4),
          solarY + Math.sin(rayAngle) * (sunSize + 4)
        );
        ctx.lineTo(
          solarX + Math.cos(rayAngle) * (sunSize + rayLength),
          solarY + Math.sin(rayAngle) * (sunSize + rayLength)
        );
        ctx.stroke();
      }
    }

    // Draw center point (panel installation)
    ctx.fillStyle = '#2196f3';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1565c0';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Panel direction indicator
    const panelAngle = (panelAzimuth + rotation) * Math.PI / 180;
    ctx.strokeStyle = '#2196f3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(panelAngle) * 40, -Math.cos(panelAngle) * 40 * Math.cos(tiltRad));
    ctx.stroke();

    // Arrow head
    ctx.fillStyle = '#2196f3';
    ctx.beginPath();
    const arrowX = Math.sin(panelAngle) * 40;
    const arrowY = -Math.cos(panelAngle) * 40 * Math.cos(tiltRad);
    ctx.moveTo(arrowX, arrowY);
    ctx.lineTo(arrowX - 8 * Math.sin(panelAngle + 0.5), arrowY + 8 * Math.cos(panelAngle + 0.5));
    ctx.lineTo(arrowX - 8 * Math.sin(panelAngle - 0.5), arrowY + 8 * Math.cos(panelAngle - 0.5));
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Legend
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fillRect(10, 10, 230, 130);
    ctx.strokeStyle = '#bbb';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, 230, 130);

    ctx.fillStyle = '#333';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('Legenda', 20, 28);

    ctx.font = '11px sans-serif';

    // Sun
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(25, 45, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#333';
    ctx.fillText('Posizione Sole', 40, 50);

    // Obstacle
    ctx.fillStyle = 'rgba(255, 87, 34, 0.6)';
    ctx.fillRect(19, 60, 12, 12);
    ctx.strokeStyle = 'rgba(255, 87, 34, 0.9)';
    ctx.strokeRect(19, 60, 12, 12);
    ctx.fillStyle = '#333';
    ctx.fillText('Ostacolo', 40, 70);

    // Panel center
    ctx.fillStyle = '#2196f3';
    ctx.beginPath();
    ctx.arc(25, 88, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2196f3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(25, 88);
    ctx.lineTo(38, 88);
    ctx.stroke();
    ctx.fillStyle = '#333';
    ctx.font = '11px sans-serif';
    ctx.fillText('Pannelli (centro)', 40, 93);

    // Note
    ctx.fillStyle = '#666';
    ctx.font = '10px sans-serif';
    ctx.fillText('Il centro = posizione impianto', 20, 113);
    ctx.fillText('Cerchi = distanza in metri', 20, 128);

  }, [obstacles, latitude, panelAzimuth, month, hour, rotation, tilt]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;

    const deltaX = e.clientX - lastMousePos.x;
    const deltaY = e.clientY - lastMousePos.y;

    setRotation(prev => (prev + deltaX * 0.5) % 360);
    setTilt(prev => Math.max(10, Math.min(80, prev + deltaY * 0.3)));

    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  return (
    <div className="space-y-4">
      <canvas
        ref={canvasRef}
        width={700}
        height={500}
        className="border border-gray-300 rounded-lg bg-white cursor-move"
        style={{ touchAction: 'none' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      />
      <div className="flex items-center justify-center space-x-6 text-sm text-gray-600">
        <div className="flex items-center space-x-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
          </svg>
          <span>Trascina per ruotare la vista</span>
        </div>
        <div>Rotazione: {rotation.toFixed(0)}°</div>
        <div>Inclinazione: {tilt.toFixed(0)}°</div>
      </div>
    </div>
  );
};

export default Shading3DViewer;
