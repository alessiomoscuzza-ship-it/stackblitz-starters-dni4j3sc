import React, { useRef, useEffect, useState } from 'react';
import type { ShadingObstacle } from '../services/shadingService';
import { calculateDetailedShading, createObstacle } from '../services/shadingService';

interface InteractiveShadingEditorProps {
  obstacles: ShadingObstacle[];
  onChange: (obstacles: ShadingObstacle[]) => void;
  latitude: number;
  panelAzimuth: number;
  hasOptimizers: boolean;
}

interface DrawnObstacle {
  id: string;
  points: { x: number; y: number }[];
  obstacleHeight: number;
  name: string;
  type: 'building' | 'tree' | 'chimney' | 'parapet' | 'other';
  isCircle?: boolean;
  radius?: number;
}

const InteractiveShadingEditor: React.FC<InteractiveShadingEditorProps> = ({
  obstacles,
  onChange,
  latitude,
  panelAzimuth,
  hasOptimizers
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawnObstacles, setDrawnObstacles] = useState<DrawnObstacle[]>([]);
  const [selectedObstacle, setSelectedObstacle] = useState<string | null>(null);
  const [drawingPoints, setDrawingPoints] = useState<{ x: number; y: number }[]>([]);
  const [isDrawingCircle, setIsDrawingCircle] = useState(false);
  const [circleCenter, setCircleCenter] = useState<{ x: number; y: number } | null>(null);
  const [tempRadius, setTempRadius] = useState(0);
  const [mode, setMode] = useState<'select' | 'draw' | 'draw-tree'>('select');
  const [newObstacleType, setNewObstacleType] = useState<'building' | 'tree' | 'chimney' | 'parapet' | 'other'>('building');
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

  // Simulation controls
  const [selectedMonth, setSelectedMonth] = useState(5);
  const [selectedHour, setSelectedHour] = useState(12);
  const [showShadows, setShowShadows] = useState(true);
  const [showDistanceLabels, setShowDistanceLabels] = useState(true);

  const CANVAS_WIDTH = 900;
  const CANVAS_HEIGHT = 700;
  const SCALE = 8; // pixels per meter
  const CENTER_X = CANVAS_WIDTH / 2;
  const CENTER_Y = CANVAS_HEIGHT / 2;
  const PANEL_WIDTH = 80; // 10m in pixels
  const PANEL_HEIGHT = 48; // 6m in pixels

  // Convert canvas coordinates to real-world coordinates
  const canvasToWorld = (x: number, y: number) => {
    const dx = (x - CENTER_X) / SCALE;
    const dy = (CENTER_Y - y) / SCALE;
    const distance = Math.sqrt(dx * dx + dy * dy);
    let angle = Math.atan2(dx, dy) * (180 / Math.PI);
    if (angle < 0) angle += 360;
    return { distance, angle, dx, dy };
  };

  // Calculate solar position
  const calculateSolarPosition = (month: number, hour: number, lat: number) => {
    const dayOfYear = [15, 45, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349][month];
    const declination = 23.45 * Math.sin((360 / 365) * (dayOfYear - 81) * (Math.PI / 180));
    const hourAngle = (hour - 12) * 15;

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
    if (hour > 12) azimuth = 360 - azimuth;

    return { elevation, azimuth };
  };

  // Calculate shadow polygon from obstacle
  const calculateShadowPolygon = (obs: DrawnObstacle, sun: { elevation: number; azimuth: number }) => {
    if (sun.elevation <= 0) return [];

    const shadowLength = obs.obstacleHeight / Math.tan(sun.elevation * Math.PI / 180);
    const shadowAngle = (sun.azimuth + 180) * Math.PI / 180;

    if (obs.isCircle && obs.radius) {
      // For circles, create shadow ellipse
      const center = obs.points[0];
      const shadowPoints = [];
      for (let i = 0; i < 32; i++) {
        const angle = (i / 32) * Math.PI * 2;
        const px = center.x + Math.cos(angle) * obs.radius;
        const py = center.y + Math.sin(angle) * obs.radius;
        const sx = px + Math.sin(shadowAngle) * shadowLength * SCALE;
        const sy = py - Math.cos(shadowAngle) * shadowLength * SCALE;
        shadowPoints.push({ x: sx, y: sy });
      }
      return shadowPoints;
    } else {
      // For polygons, project each point
      return obs.points.map(p => ({
        x: p.x + Math.sin(shadowAngle) * shadowLength * SCALE,
        y: p.y - Math.cos(shadowAngle) * shadowLength * SCALE
      }));
    }
  };

  // Draw everything
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Background
    ctx.fillStyle = '#f0f9ff';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Grid (lighter, every 5m)
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    for (let x = 0; x <= CANVAS_WIDTH; x += SCALE * 5) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += SCALE * 5) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // Distance circles with clear labels
    const distances = [5, 10, 15, 20, 25, 30];
    ctx.lineWidth = 2;
    distances.forEach((dist, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? '#9ca3af' : '#d1d5db';
      ctx.beginPath();
      ctx.arc(CENTER_X, CENTER_Y, dist * SCALE, 0, Math.PI * 2);
      ctx.stroke();

      if (showDistanceLabels) {
        ctx.fillStyle = '#374151';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${dist}m`, CENTER_X, CENTER_Y - dist * SCALE - 5);
      }
    });

    // Cardinal directions
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NORD', CENTER_X, 25);
    ctx.fillText('SUD', CENTER_X, CANVAS_HEIGHT - 10);
    ctx.textAlign = 'left';
    ctx.fillText('EST', CANVAS_WIDTH - 45, CENTER_Y + 5);
    ctx.textAlign = 'right';
    ctx.fillText('OVEST', 50, CENTER_Y + 5);
    ctx.textAlign = 'left';

    // Calculate sun position
    const sun = calculateSolarPosition(selectedMonth, selectedHour, latitude);
    const sunVisible = sun.elevation > 0;

    // Draw shadows first (behind everything)
    if (showShadows && sunVisible) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      drawnObstacles.forEach(obs => {
        const shadowPoints = calculateShadowPolygon(obs, sun);
        if (shadowPoints.length === 0) return;

        ctx.beginPath();
        if (obs.isCircle && obs.radius) {
          // Draw circle shadow
          obs.points.forEach(p => {
            ctx.arc(p.x, p.y, obs.radius!, 0, Math.PI * 2);
          });
          shadowPoints.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
        } else {
          // Draw polygon shadow
          obs.points.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.closePath();
          shadowPoints.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.closePath();
        }
        ctx.fill();
      });
    }

    // Draw solar panel (center)
    const panelAngle = panelAzimuth * Math.PI / 180;
    ctx.save();
    ctx.translate(CENTER_X, CENTER_Y);
    ctx.rotate(panelAngle);

    // Panel shadow/depth
    ctx.fillStyle = '#1565c0';
    ctx.fillRect(-PANEL_WIDTH / 2 + 2, -PANEL_HEIGHT / 2 + 2, PANEL_WIDTH, PANEL_HEIGHT);

    // Panel main
    ctx.fillStyle = '#2196f3';
    ctx.strokeStyle = '#0d47a1';
    ctx.lineWidth = 3;
    ctx.fillRect(-PANEL_WIDTH / 2, -PANEL_HEIGHT / 2, PANEL_WIDTH, PANEL_HEIGHT);
    ctx.strokeRect(-PANEL_WIDTH / 2, -PANEL_HEIGHT / 2, PANEL_WIDTH, PANEL_HEIGHT);

    // Panel grid
    ctx.strokeStyle = '#1976d2';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-PANEL_WIDTH / 2 + (PANEL_WIDTH / 5) * i, -PANEL_HEIGHT / 2);
      ctx.lineTo(-PANEL_WIDTH / 2 + (PANEL_WIDTH / 5) * i, PANEL_HEIGHT / 2);
      ctx.stroke();
    }
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-PANEL_WIDTH / 2, -PANEL_HEIGHT / 2 + (PANEL_HEIGHT / 4) * i);
      ctx.lineTo(PANEL_WIDTH / 2, -PANEL_HEIGHT / 2 + (PANEL_HEIGHT / 4) * i);
      ctx.stroke();
    }

    // Orientation arrow
    ctx.fillStyle = '#ffd700';
    ctx.strokeStyle = '#f57c00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -PANEL_HEIGHT / 2 - 15);
    ctx.lineTo(-10, -PANEL_HEIGHT / 2 - 30);
    ctx.lineTo(0, -PANEL_HEIGHT / 2 - 22);
    ctx.lineTo(10, -PANEL_HEIGHT / 2 - 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Center marker
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = '#0d47a1';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IMPIANTO FOTOVOLTAICO', CENTER_X, CENTER_Y + PANEL_HEIGHT / 2 + 25);

    // Draw obstacles
    drawnObstacles.forEach(obs => {
      const isSelected = obs.id === selectedObstacle;

      let color = '#ef4444';
      switch (obs.type) {
        case 'tree': color = '#22c55e'; break;
        case 'chimney': color = '#6b7280'; break;
        case 'parapet': color = '#92400e'; break;
        case 'building': color = '#ef4444'; break;
        default: color = '#64748b';
      }

      if (obs.isCircle && obs.radius && obs.points.length > 0) {
        // Draw circle
        const center = obs.points[0];
        ctx.fillStyle = isSelected ? color : color + 'dd';
        ctx.strokeStyle = isSelected ? '#000' : '#333';
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.beginPath();
        ctx.arc(center.x, center.y, obs.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Distance line from center
        if (isSelected || showDistanceLabels) {
          const world = canvasToWorld(center.x, center.y);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(CENTER_X, CENTER_Y);
          ctx.lineTo(center.x, center.y);
          ctx.stroke();
          ctx.setLineDash([]);

          // Distance label
          const midX = (CENTER_X + center.x) / 2;
          const midY = (CENTER_Y + center.y) / 2;
          ctx.fillStyle = '#fff';
          ctx.fillRect(midX - 25, midY - 10, 50, 20);
          ctx.strokeStyle = '#64748b';
          ctx.strokeRect(midX - 25, midY - 10, 50, 20);
          ctx.fillStyle = '#1f2937';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${world.distance.toFixed(1)}m`, midX, midY + 4);
        }

        // Height label
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.strokeText(`${obs.obstacleHeight}m`, center.x, center.y + 4);
        ctx.fillText(`${obs.obstacleHeight}m`, center.x, center.y + 4);

        // Name
        ctx.fillStyle = '#000';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(obs.name, center.x, center.y - obs.radius - 8);

      } else if (obs.points.length > 0) {
        // Draw polygon
        ctx.fillStyle = isSelected ? color : color + 'dd';
        ctx.strokeStyle = isSelected ? '#000' : '#333';
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.beginPath();
        obs.points.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Calculate center
        const centerX = obs.points.reduce((sum, p) => sum + p.x, 0) / obs.points.length;
        const centerY = obs.points.reduce((sum, p) => sum + p.y, 0) / obs.points.length;

        // Distance line from center
        if (isSelected || showDistanceLabels) {
          const world = canvasToWorld(centerX, centerY);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(CENTER_X, CENTER_Y);
          ctx.lineTo(centerX, centerY);
          ctx.stroke();
          ctx.setLineDash([]);

          // Distance label
          const midX = (CENTER_X + centerX) / 2;
          const midY = (CENTER_Y + centerY) / 2;
          ctx.fillStyle = '#fff';
          ctx.fillRect(midX - 25, midY - 10, 50, 20);
          ctx.strokeStyle = '#64748b';
          ctx.strokeRect(midX - 25, midY - 10, 50, 20);
          ctx.fillStyle = '#1f2937';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${world.distance.toFixed(1)}m`, midX, midY + 4);
        }

        // Height label
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.strokeText(`${obs.obstacleHeight}m`, centerX, centerY + 4);
        ctx.fillText(`${obs.obstacleHeight}m`, centerX, centerY + 4);

        // Name
        ctx.fillStyle = '#000';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        const minY = Math.min(...obs.points.map(p => p.y));
        ctx.fillText(obs.name, centerX, minY - 8);

        // Draw points
        obs.points.forEach((p, i) => {
          ctx.fillStyle = isSelected ? '#fbbf24' : '#94a3b8';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    });

    // Draw current drawing polygon
    if (mode === 'draw' && drawingPoints.length > 0) {
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      drawingPoints.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      if (mousePos) {
        ctx.lineTo(mousePos.x, mousePos.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw points
      drawingPoints.forEach(p => {
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Draw current circle drawing
    if (mode === 'draw-tree' && circleCenter && mousePos) {
      const radius = Math.sqrt(
        Math.pow(mousePos.x - circleCenter.x, 2) +
        Math.pow(mousePos.y - circleCenter.y, 2)
      );
      ctx.strokeStyle = '#22c55e';
      ctx.fillStyle = 'rgba(34, 197, 94, 0.3)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(circleCenter.x, circleCenter.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Show radius
      ctx.fillStyle = '#000';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${(radius / SCALE).toFixed(1)}m`, circleCenter.x, circleCenter.y);
    }

    // Draw sun
    if (sunVisible) {
      const sunDist = 80;
      const sunAngle = sun.azimuth * Math.PI / 180;
      const sunX = CENTER_X + Math.sin(sunAngle) * sunDist;
      const sunY = CENTER_Y - Math.cos(sunAngle) * sunDist;

      // Sun glow
      const gradient = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 20);
      gradient.addColorStop(0, 'rgba(255, 215, 0, 0.8)');
      gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
      ctx.fill();

      // Sun body
      ctx.fillStyle = '#ffd700';
      ctx.strokeStyle = '#ff9800';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sun rays
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(sunX + Math.cos(angle) * 16, sunY + Math.sin(angle) * 16);
        ctx.lineTo(sunX + Math.cos(angle) * 22, sunY + Math.sin(angle) * 22);
        ctx.stroke();
      }

      // Sun info box
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(sunX + 25, sunY - 20, 85, 40);
      ctx.strokeStyle = '#ff9800';
      ctx.lineWidth = 2;
      ctx.strokeRect(sunX + 25, sunY - 20, 85, 40);

      ctx.fillStyle = '#000';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Az: ${sun.azimuth.toFixed(0)}°`, sunX + 30, sunY - 5);
      ctx.fillText(`Alt: ${sun.elevation.toFixed(0)}°`, sunX + 30, sunY + 10);
    }

  }, [drawnObstacles, selectedObstacle, drawingPoints, mousePos, circleCenter, mode, selectedMonth, selectedHour, showShadows, showDistanceLabels, panelAzimuth, latitude]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (mode === 'select') {
      // Check if clicking on an obstacle
      let clicked = null;
      for (const obs of drawnObstacles) {
        if (obs.isCircle && obs.radius && obs.points.length > 0) {
          const center = obs.points[0];
          const dist = Math.sqrt(Math.pow(x - center.x, 2) + Math.pow(y - center.y, 2));
          if (dist <= obs.radius) {
            clicked = obs;
            break;
          }
        } else {
          // Point in polygon test
          let inside = false;
          for (let i = 0, j = obs.points.length - 1; i < obs.points.length; j = i++) {
            const xi = obs.points[i].x, yi = obs.points[i].y;
            const xj = obs.points[j].x, yj = obs.points[j].y;
            const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
          }
          if (inside) {
            clicked = obs;
            break;
          }
        }
      }
      setSelectedObstacle(clicked ? clicked.id : null);

    } else if (mode === 'draw') {
      // Add point to polygon
      setDrawingPoints([...drawingPoints, { x, y }]);

    } else if (mode === 'draw-tree') {
      if (!circleCenter) {
        // First click: set center
        setCircleCenter({ x, y });
      } else {
        // Second click: complete circle
        const radius = Math.sqrt(
          Math.pow(x - circleCenter.x, 2) +
          Math.pow(y - circleCenter.y, 2)
        );
        if (radius > 5) {
          const newObs: DrawnObstacle = {
            id: `obs-${Date.now()}`,
            points: [circleCenter],
            obstacleHeight: 8,
            name: `Albero ${drawnObstacles.length + 1}`,
            type: 'tree',
            isCircle: true,
            radius: radius
          };
          setDrawnObstacles([...drawnObstacles, newObs]);
          setSelectedObstacle(newObs.id);
        }
        setCircleCenter(null);
        setMode('select');
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePos({ x, y });
  };

  const completePolygon = () => {
    if (drawingPoints.length >= 3) {
      const newObs: DrawnObstacle = {
        id: `obs-${Date.now()}`,
        points: [...drawingPoints],
        obstacleHeight: 5,
        name: `Ostacolo ${drawnObstacles.length + 1}`,
        type: newObstacleType
      };
      setDrawnObstacles([...drawnObstacles, newObs]);
      setSelectedObstacle(newObs.id);
    }
    setDrawingPoints([]);
    setMode('select');
  };

  const cancelDrawing = () => {
    setDrawingPoints([]);
    setCircleCenter(null);
    setMode('select');
  };

  const updateSelectedObstacle = (updates: Partial<DrawnObstacle>) => {
    if (!selectedObstacle) return;
    setDrawnObstacles(drawnObstacles.map(obs =>
      obs.id === selectedObstacle ? { ...obs, ...updates } : obs
    ));
  };

  const deleteSelectedObstacle = () => {
    if (!selectedObstacle) return;
    setDrawnObstacles(drawnObstacles.filter(obs => obs.id !== selectedObstacle));
    setSelectedObstacle(null);
  };

  // Convert drawn obstacles to shading obstacles for calculation
  useEffect(() => {
    const shadingObs: ShadingObstacle[] = drawnObstacles.map(obs => {
      const centerX = obs.isCircle && obs.points.length > 0
        ? obs.points[0].x
        : obs.points.reduce((sum, p) => sum + p.x, 0) / obs.points.length;
      const centerY = obs.isCircle && obs.points.length > 0
        ? obs.points[0].y
        : obs.points.reduce((sum, p) => sum + p.y, 0) / obs.points.length;

      const world = canvasToWorld(centerX, centerY);

      // Determine direction
      let direction: any = 'S';
      if (world.angle >= 337.5 || world.angle < 22.5) direction = 'N';
      else if (world.angle >= 22.5 && world.angle < 67.5) direction = 'NE';
      else if (world.angle >= 67.5 && world.angle < 112.5) direction = 'E';
      else if (world.angle >= 112.5 && world.angle < 157.5) direction = 'SE';
      else if (world.angle >= 157.5 && world.angle < 202.5) direction = 'S';
      else if (world.angle >= 202.5 && world.angle < 247.5) direction = 'SW';
      else if (world.angle >= 247.5 && world.angle < 292.5) direction = 'W';
      else direction = 'NW';

      // Calculate width in degrees
      let width = 10;
      if (obs.isCircle && obs.radius) {
        width = (obs.radius / SCALE / world.distance) * 180 / Math.PI * 2;
      } else {
        const maxDist = Math.max(...obs.points.map(p => {
          const dx = p.x - centerX;
          const dy = p.y - centerY;
          return Math.sqrt(dx * dx + dy * dy);
        })) / SCALE;
        width = (maxDist / world.distance) * 180 / Math.PI * 2;
      }

      return createObstacle(
        obs.type === 'tree' ? 'tree_evergreen' : obs.type,
        direction,
        world.distance,
        obs.obstacleHeight,
        Math.min(width, 90),
        50
      );
    });

    onChange(shadingObs);
  }, [drawnObstacles]);

  const selectedObs = drawnObstacles.find(obs => obs.id === selectedObstacle);

  // Calculate losses
  const analysis = drawnObstacles.length > 0
    ? calculateDetailedShading(
        drawnObstacles.map(obs => {
          const centerX = obs.isCircle && obs.points.length > 0
            ? obs.points[0].x
            : obs.points.reduce((sum, p) => sum + p.x, 0) / obs.points.length;
          const centerY = obs.isCircle && obs.points.length > 0
            ? obs.points[0].y
            : obs.points.reduce((sum, p) => sum + p.y, 0) / obs.points.length;

          const world = canvasToWorld(centerX, centerY);

          let direction: any = 'S';
          if (world.angle >= 337.5 || world.angle < 22.5) direction = 'N';
          else if (world.angle >= 22.5 && world.angle < 67.5) direction = 'NE';
          else if (world.angle >= 67.5 && world.angle < 112.5) direction = 'E';
          else if (world.angle >= 112.5 && world.angle < 157.5) direction = 'SE';
          else if (world.angle >= 157.5 && world.angle < 202.5) direction = 'S';
          else if (world.angle >= 202.5 && world.angle < 247.5) direction = 'SW';
          else if (world.angle >= 247.5 && world.angle < 292.5) direction = 'W';
          else direction = 'NW';

          let width = 10;
          if (obs.isCircle && obs.radius) {
            width = (obs.radius / SCALE / world.distance) * 180 / Math.PI * 2;
          } else {
            const maxDist = Math.max(...obs.points.map(p => {
              const dx = p.x - centerX;
              const dy = p.y - centerY;
              return Math.sqrt(dx * dx + dy * dy);
            })) / SCALE;
            width = (maxDist / world.distance) * 180 / Math.PI * 2;
          }

          return createObstacle(
            obs.type === 'tree' ? 'tree_evergreen' : obs.type,
            direction,
            world.distance,
            obs.obstacleHeight,
            Math.min(width, 90),
            50
          );
        }),
        latitude,
        panelAzimuth,
        hasOptimizers
      )
    : null;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Editor Grafico Ombreggiamento</h3>
          <p className="text-sm text-gray-600">
            {mode === 'select' && 'Clicca su un ostacolo per selezionarlo e modificarlo'}
            {mode === 'draw' && 'Clicca per aggiungere punti. Minimo 3 punti. Clicca "Completa" quando finito.'}
            {mode === 'draw-tree' && 'Clicca per il centro dell\'albero, poi clicca di nuovo per impostare il raggio'}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setMode('select')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              mode === 'select'
                ? 'bg-brand-blue text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Seleziona
          </button>
          <button
            onClick={() => { setMode('draw'); setDrawingPoints([]); }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              mode === 'draw'
                ? 'bg-brand-blue text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Disegna Ostacolo
          </button>
          <button
            onClick={() => { setMode('draw-tree'); setCircleCenter(null); }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              mode === 'draw-tree'
                ? 'bg-green-600 text-white'
                : 'bg-green-100 text-green-800 hover:bg-green-200'
            }`}
          >
            Disegna Albero
          </button>
        </div>
      </div>

      {mode === 'draw' && drawingPoints.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-3 flex justify-between items-center">
          <div>
            <p className="text-sm font-medium text-blue-900">
              {drawingPoints.length} punt{drawingPoints.length === 1 ? 'o' : 'i'} aggiunti
            </p>
            <p className="text-xs text-blue-700">
              {drawingPoints.length < 3 ? `Aggiungi almeno ${3 - drawingPoints.length} punt${3 - drawingPoints.length === 1 ? 'o' : 'i'}` : 'Pronto per completare'}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={cancelDrawing}
              className="px-3 py-1 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm"
            >
              Annulla
            </button>
            <button
              onClick={completePolygon}
              disabled={drawingPoints.length < 3}
              className="px-3 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm"
            >
              Completa Poligono
            </button>
          </div>
        </div>
      )}

      {mode === 'draw-tree' && circleCenter && (
        <div className="bg-green-50 border border-green-200 rounded-md p-3">
          <p className="text-sm font-medium text-green-900">
            Centro posizionato. Clicca per impostare il raggio dell'albero.
          </p>
          <button
            onClick={cancelDrawing}
            className="mt-2 px-3 py-1 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm"
          >
            Annulla
          </button>
        </div>
      )}

      {mode === 'draw' && drawingPoints.length === 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tipo Ostacolo da Disegnare
          </label>
          <select
            value={newObstacleType}
            onChange={(e) => setNewObstacleType(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="building">Edificio</option>
            <option value="chimney">Camino/Antenna</option>
            <option value="parapet">Parapetto/Muro</option>
            <option value="other">Altro</option>
          </select>
        </div>
      )}

      <div className="grid grid-cols-4 gap-3 mb-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Mese
          </label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value={0}>Gennaio</option>
            <option value={1}>Febbraio</option>
            <option value={2}>Marzo</option>
            <option value={3}>Aprile</option>
            <option value={4}>Maggio</option>
            <option value={5}>Giugno</option>
            <option value={6}>Luglio</option>
            <option value={7}>Agosto</option>
            <option value={8}>Settembre</option>
            <option value={9}>Ottobre</option>
            <option value={10}>Novembre</option>
            <option value={11}>Dicembre</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Ora
          </label>
          <input
            type="range"
            min="6"
            max="19"
            value={selectedHour}
            onChange={(e) => setSelectedHour(parseInt(e.target.value))}
            className="w-full"
          />
          <div className="text-center text-sm text-gray-600 mt-1">
            {selectedHour}:00
          </div>
        </div>
        <div className="flex items-end">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={showShadows}
              onChange={(e) => setShowShadows(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-sm font-medium text-gray-700">
              Mostra Ombre
            </span>
          </label>
        </div>
        <div className="flex items-end">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={showDistanceLabels}
              onChange={(e) => setShowDistanceLabels(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-sm font-medium text-gray-700">
              Mostra Distanze
            </span>
          </label>
        </div>
      </div>

      <div className="border-2 border-gray-300 rounded-lg overflow-hidden bg-white shadow-lg">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onClick={handleCanvasClick}
          onMouseMove={handleCanvasMouseMove}
          className="cursor-crosshair w-full h-auto"
        />
      </div>

      {selectedObs && (
        <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-md font-semibold text-gray-800">Modifica Ostacolo</h4>
            <button
              onClick={deleteSelectedObstacle}
              className="px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600 text-sm"
            >
              Elimina
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nome
              </label>
              <input
                type="text"
                value={selectedObs.name}
                onChange={(e) => updateSelectedObstacle({ name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Altezza Ostacolo (m)
              </label>
              <input
                type="number"
                value={selectedObs.obstacleHeight}
                onChange={(e) => updateSelectedObstacle({ obstacleHeight: parseFloat(e.target.value) || 0 })}
                min="0.5"
                step="0.5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
              <p className="text-xs text-gray-500 mt-1">
                Differenza di altezza rispetto ai pannelli
              </p>
            </div>
          </div>
        </div>
      )}

      {analysis && (
        <div className="bg-white border-2 border-orange-300 rounded-lg p-4">
          <h4 className="text-md font-semibold text-gray-800 mb-3">Analisi Perdite Ombreggiamento</h4>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-orange-50 p-3 rounded-md">
              <p className="text-sm text-gray-600">Perdita Totale Annua</p>
              <p className="text-2xl font-bold text-orange-600">{analysis.totalLoss.toFixed(1)}%</p>
            </div>
            <div className="bg-blue-50 p-3 rounded-md">
              <p className="text-sm text-gray-600">Fattore Riduzione</p>
              <p className="text-2xl font-bold text-blue-600">{((1 - analysis.totalLoss / 100) * 100).toFixed(1)}%</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-700">Perdite Mensili:</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'].map((month, idx) => (
                <div key={month} className="flex justify-between bg-gray-100 px-2 py-1 rounded">
                  <span className="font-medium">{month}:</span>
                  <span className="text-orange-600 font-semibold">{analysis.monthlyLosses[idx].toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>

          {analysis.recommendations.length > 0 && (
            <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-sm font-semibold text-yellow-900 mb-1">Raccomandazioni:</p>
              <ul className="text-xs text-yellow-800 space-y-1">
                {analysis.recommendations.map((rec, idx) => (
                  <li key={idx}>• {rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {drawnObstacles.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-md p-3">
          <p className="text-sm text-green-800">
            <strong>{drawnObstacles.length}</strong> ostacol{drawnObstacles.length === 1 ? 'o' : 'i'} disegnat{drawnObstacles.length === 1 ? 'o' : 'i'}.
            Usa i controlli mese/ora per simulare le ombre durante l'anno.
          </p>
        </div>
      )}
    </div>
  );
};

export default InteractiveShadingEditor;
