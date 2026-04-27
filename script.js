let player, pitchShift, distNode, reverbNode;
let isReversed = false;
let isLooping = false;
let playStartTime = 0;
let startOffset = 0;
const status = document.getElementById('status');

// Initialize Tone.js Effects
const initAudio = () => {
    reverbNode = new Tone.Reverb(2).toDestination();
    reverbNode.wet.value = 0;
    pitchShift = new Tone.PitchShift(0).connect(reverbNode);
    distNode = new Tone.Distortion(0).connect(pitchShift);
    player = new Tone.Player().connect(distNode);
};

initAudio();

// File Upload Logic with iPhone Wake-up
document.getElementById('audioUpload').onchange = async (e) => {
    status.innerText = "Status: Reading file...";
    
    // CRUCIAL FOR IPHONE: Wake up audio context on user interaction
    await Tone.start();
    if (Tone.context.state !== 'running') {
        await Tone.context.resume();
    }

    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            status.innerText = "Status: Decoding...";
            const arrayBuffer = event.target.result;
            
            // Using the Tone.js context to decode
            const audioBuffer = await Tone.context.decodeAudioData(arrayBuffer);
            player.buffer = audioBuffer;
            
            document.getElementById('seekBar').max = player.buffer.duration;
            status.innerText = "Status: Audio Loaded ✅";
        } catch (err) {
            console.error(err);
            status.innerText = "Status: Error decoding (Try 'Edit & Save' on iPhone)";
        }
    };
    reader.readAsArrayBuffer(file);
};

const updateEffects = () => {
    if (!player || !player.loaded) return;
    player.playbackRate = parseFloat(document.getElementById('speed').value);
    pitchShift.pitch = parseFloat(document.getElementById('pitch').value);
    distNode.distortion = parseFloat(document.getElementById('quality').value);
    reverbNode.wet.value = parseFloat(document.getElementById('reverb').value);
    player.loop = isLooping;
};

const playAudio = async () => {
    // Second wake-up call to ensure audio isn't suspended
    await Tone.start();
    if (Tone.context.state !== 'running') {
        await Tone.context.resume();
    }

    if (!player.loaded) {
        status.innerText = "Status: Load audio first!";
        return;
    }

    player.stop();
    updateEffects();
    player.reverse = isReversed;
    
    startOffset = parseFloat(document.getElementById('seekBar').value);
    playStartTime = Tone.now();
    
    player.start(0, startOffset);
    status.innerText = "Status: Playing... 🔊";
};

// UI Refresh Loop
setInterval(() => {
    if (player && player.state === "started") {
        const speed = player.playbackRate;
        const elapsed = Tone.now() - playStartTime;
        let currentPos = isReversed ? startOffset - (elapsed * speed) : startOffset + (elapsed * speed);

        // Handle Looping Logic for UI
        if (isLooping) {
            if (currentPos > player.buffer.duration) {
                playStartTime = Tone.now();
                startOffset = 0;
                currentPos = 0;
            } else if (currentPos < 0) {
                playStartTime = Tone.now();
                startOffset = player.buffer.duration;
                currentPos = player.buffer.duration;
            }
        }

        if (!isLooping && (currentPos < 0 || currentPos > player.buffer.duration)) {
            player.stop();
            status.innerText = "Status: Finished";
        } else {
            document.getElementById('seekBar').value = currentPos;
            document.getElementById('timeDisplay').innerText = currentPos.toFixed(2) + "s";
        }
    }
}, 50);

// Control Listeners
document.getElementById('loopBtn').onclick = () => {
    isLooping = !isLooping;
    document.getElementById('loopBtn').innerText = isLooping ? "🔁 Loop: On" : "🔁 Loop: Off";
    if (player.loaded) player.loop = isLooping;
};

window.resetSlider = (id, value) => {
    document.getElementById(id).value = value;
    if (id === 'seekBar') {
        document.getElementById('timeDisplay').innerText = value.toFixed(2) + "s";
    }
    updateEffects();
};

document.getElementById('seekBar').oninput = (e) => {
    document.getElementById('timeDisplay').innerText = parseFloat(e.target.value).toFixed(2) + "s";
};

document.getElementById('seekBar').onchange = () => {
    if (player.state === "started") playAudio();
};

document.getElementById('playBtn').onclick = playAudio;

document.getElementById('stopBtn').onclick = () => { 
    player.stop(); 
    status.innerText = "Status: Stopped"; 
};

document.getElementById('reverseBtn').onclick = () => {
    isReversed = !isReversed;
    status.innerText = isReversed ? "Status: Reverse Mode" : "Status: Normal Mode";
    if (player.state === "started") playAudio();
};

// Real-time effect updates
document.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', updateEffects);
});
