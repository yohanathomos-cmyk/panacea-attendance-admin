/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Sound Synthesis using Web Audio API to bypass external audio asset dependencies
export function playSuccessSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    
    const ctx = new AudioContextClass();
    
    // First note (pleasant chime)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    gain1.gain.setValueAtTime(0.15, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.3);
    
    // Second note shortly after
    setTimeout(() => {
      try {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
        gain2.gain.setValueAtTime(0.15, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        
        osc2.start(ctx.currentTime);
        osc2.stop(ctx.currentTime + 0.4);
      } catch (e) {
        console.error("Audio step 2 failed", e);
      }
    }, 120);

  } catch (err) {
    console.error("Failed to play synthesis sound:", err);
  }
}

export function playErrorSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, ctx.currentTime); // Low buzz
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
  } catch (err) {
    console.error("Failed to play error sound:", err);
  }
}

// Speak Bengali sentence
export function speakStudentCheckIn(studentNameBn: string, isLate: boolean = false) {
  try {
    if (!('speechSynthesis' in window)) return;
    
    // Cancel ongoing speech to prevent queuing lag
    window.speechSynthesis.cancel();
    
    const text = isLate 
      ? `${studentNameBn}, আপনার বিলম্ব হাজিরা গৃহীত হয়েছে` 
      : `${studentNameBn}, আপনার হাজিরা গৃহীত হয়েছে`;
      
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'bn-BD';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    // Try to find a bengali voice explicitly
    const voices = window.speechSynthesis.getVoices();
    const bnVoice = voices.find(v => v.lang.includes('bn'));
    if (bnVoice) {
      utterance.voice = bnVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.error("Failed to speak student name via Synthesis:", err);
  }
}

export function speakTeacherCheckIn(teacherNameBn: string) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    
    const text = `শিক্ষক ${teacherNameBn}, স্বাগতম। আপনার উপস্থিতি নথিভুক্ত করা হয়েছে`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'bn-BD';
    utterance.rate = 0.95;
    
    const voices = window.speechSynthesis.getVoices();
    const bnVoice = voices.find(v => v.lang.includes('bn'));
    if (bnVoice) {
      utterance.voice = bnVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.error("Failed to speak teacher name via Synthesis:", err);
  }
}
