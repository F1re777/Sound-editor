let player, pitchShift, distNode, reverbNode;
let isReversed = false;
let isLooping = false;
let playStartTime = 0;
let startOffset = 0;
const status = document.getElementById('status');

const initAudio = () => {
    reverbNode = new Tone.Reverb(2).toDestination();
    reverbNode.wet.value = 0;
    pitchShift = new Tone.PitchShift(0).connect(reverbNode);
    distNode = new Tone.Distortion(0).connect(pitchShift);
    player = new Tone.Player().connect(distNode);
};

initAudio();

document.getElementById('audioUpload').onchange = (e) => {
    status.innerText = "Status: Reading file...";
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            status.innerText = "Status: Decoding...";
            await Tone.start();
            const arrayBuffer = event.target.result;
            const audioBuffer = await Tone.context.decodeAudioData(arrayBuffer);
            player.buffer = audioBuffer;
            document.getElementById('seekBar').max = player.buffer.duration;
            status.innerText = "Status: Audio Loaded ✅";
        } catch (err) {
            status.innerText = "Status: Error decoding audio!";
        }
    };
    reader.readAsArrayBuffer(file);
};

const updateEffects = () => {
    if (!player.loaded) return;
    player.playbackRate = parseFloat(document.getElementById('speed').value);
    pitchShift.pitch = parseFloat(document.getElementById('pitch').value);
    distNode.distortion = parseFloat(document.getElementById('quality').value);
    reverbNode.wet.value = parseFloat(document.getElementById('reverb').value);
    player.loop = isLooping;
};

const playAudio = async () => {
    await Tone.start();
    if (!player.loaded) return;
    player.stop();
    updateEffects();
    player.reverse = isReversed;
    startOffset = parseFloat(document.getElementById('seekBar').value);
    playStartTime = Tone.now();
    player.start(0, startOffset);
    status.innerText = "Status: Playing... 🔊";
};

setInterval(() => {
    if (player.state === "started") {
        const speed = player.playbackRate;
        const elapsed = Tone.now() - playStartTime;
        let currentPos = isReversed ? startOffset - (elapsed * speed) : startOffset + (elapsed * speed);

        // Handle Looping Logic manually for the UI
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

document.getElementById('loopBtn').onclick = () => {
    isLooping = !isLooping;
    document.getElementById('loopBtn').innerText = isLooping ? "🔁 Loop: On" : "🔁 Loop: Off";
    if (player.loaded) player.loop = isLooping;
};

window.resetSlider = (id, value) => {
    document.getElementById(id).value = value;
    if (id === 'seekBar') document.getElementById('timeDisplay').innerText = value.toFixed(2) + "s";
    updateEffects();
};

document.getElementById('seekBar').oninput = (e) => {
    document.getElementById('timeDisplay').innerText = parseFloat(e.target.value).toFixed(2) + "s";
};

document.getElementById('seekBar').onchange = (e) => {
    if (player.state === "started") playAudio();
};

document.getElementById('playBtn').onclick = playAudio;
document.getElementById('stopBtn').onclick = () => { player.stop(); status.innerText = "Status: Stopped"; };
document.getElementById('reverseBtn').onclick = () => {
    isReversed = !isReversed;
    status.innerText = isReversed ? "Status: Reverse Mode" : "Status: Normal Mode";
};

document.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', updateEffects);
});
