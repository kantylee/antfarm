// 陀螺儀傾斜 + 手機搖晃偵測（搖鈴節拍！）+ 觸控拖曳整合控制器

import { JAR_CONFIG } from '../shared/config.js';
import { AdaptiveShakeDetector, TiltSmoother } from '../shared/motion-filter.js';

export class TiltInput {
  constructor(onStatus, onShake) {
    this.onStatus = onStatus || (() => {});
    this.onShake = onShake || (() => {});
    this.sensorActive = false;
    this.sensorAngle = 0;
    this.manualAngle = 0;
    this.smoothedAngle = 0;
    this.isDragging = false;
    this._smoother = new TiltSmoother();
    this._shake = new AdaptiveShakeDetector();
    this._orientationHandler = this._handleOrientation.bind(this);
    this._motionHandler = this._handleMotion.bind(this);
  }

  get needsIosPermission() {
    return typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  }

  async enableSensor() {
    if (!window.isSecureContext) {
      this.onStatus('HTTP 模式：請左右拖曳罐子或滑桿倒果凍');
      return false;
    }
    if (typeof DeviceOrientationEvent === 'undefined') {
      this.onStatus('此裝置無陀螺儀，請直接拖曳罐子');
      return false;
    }
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') {
          this.onStatus('未授權感測器，已切換為觸控拖曳模式');
          return false;
        }
      }
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        try { await DeviceMotionEvent.requestPermission(); } catch {}
      }
      window.addEventListener('deviceorientation', this._orientationHandler);
      window.addEventListener('devicemotion', this._motionHandler);
      this.sensorActive = true;
      this.onStatus('陀螺儀＋搖一搖已啟用！歪手機倒果凍、即可操作');
      return true;
    } catch {
      this.onStatus('無法啟用陀螺儀，請使用拖曳或滑桿');
      return false;
    }
  }

  _handleOrientation(ev) {
    if (ev.gamma == null) return;
    this.sensorAngle = this._smoother.feedOrientation(ev.gamma, ev.beta, 1.25, JAR_CONFIG.maxTiltDeg);
  }

  _handleMotion(ev) {
    const acc = ev.accelerationIncludingGravity || ev.acceleration;
    if (!acc) return;
    const res = this._shake.feed(acc.x || 0, acc.y || 0, acc.z || 0, performance.now());
    if (res.triggered) {
      this.onShake(res.intensity, res.bpm);
    }
  }

  attachDragElement(el) {
    let startX = 0;
    let startAngle = 0;
    let pointerId = null;

    el.addEventListener('pointerdown', (ev) => {
      pointerId = ev.pointerId;
      this.isDragging = true;
      startX = ev.clientX;
      startAngle = this.smoothedAngle;
      el.setPointerCapture?.(pointerId);
    });

    el.addEventListener('pointermove', (ev) => {
      if (!this.isDragging || ev.pointerId !== pointerId) return;
      const dx = ev.clientX - startX;
      this.manualAngle = Math.max(-JAR_CONFIG.maxTiltDeg, Math.min(JAR_CONFIG.maxTiltDeg, startAngle + dx * 0.55));
    });

    const endDrag = () => {
      this.isDragging = false;
      pointerId = null;
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
  }

  setManualAngle(deg) {
    this.manualAngle = Math.max(-JAR_CONFIG.maxTiltDeg, Math.min(JAR_CONFIG.maxTiltDeg, deg));
  }

  update(dt) {
    if (!this.isDragging && !this.sensorActive) {
      this.manualAngle += (0 - this.manualAngle) * Math.min(1, dt * 6);
    }
    const target = this.isDragging ? this.manualAngle : (this.sensorActive ? this.sensorAngle : this.manualAngle);
    this.smoothedAngle += (target - this.smoothedAngle) * Math.min(1, dt * 11);
    return this.smoothedAngle;
  }
}
