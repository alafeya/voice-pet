import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

function App() {
  const [volume, setVolume] = useState(0);
  const [status, setStatus] = useState("listening");
  const [speechText, setSpeechText] = useState("");

  // 🗣️ Pet speaking function
  const petSpeak = (text) => {
    if (!window.speechSynthesis) {
      console.warn("Speech synthesis not supported");
      return;
    }

    window.speechSynthesis.cancel(); // clear old speech
    setSpeechText(text);

    const speakNow = () => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = 1.2;
      utterance.rate = 1;
      utterance.volume = 1;

      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        utterance.voice = voices.find((v) => v.lang.startsWith("en")) || voices[0];
      }

      console.log("Pet says:", text);
      window.speechSynthesis.speak(utterance);
    };

    // Wait for voices if needed
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = speakNow;
    } else {
      speakNow();
    }
  };

  // 🎤 Speech recognition setup
  useEffect(() => {
    if (!("webkitSpeechRecognition" in window)) {
      console.warn("Speech Recognition not supported in this browser.");
      return;
    }

    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      const transcript = event.results[event.results.length - 1][0].transcript
        .trim()
        .toLowerCase();

      console.log("Heard:", transcript);

      if (transcript.includes("hello")) {
        setStatus("waving");
        petSpeak("Hi friend! Nice to see you!");
      } else if (transcript.includes("bye")) {
        setStatus("hiding");
        petSpeak("See you later! Bye bye!");
      } else if (transcript.includes("good morning")) {
        setStatus("waving");
        petSpeak("Good morning! Have a lovely day!");
      }
    };

    recognition.onerror = (err) => console.error("Speech recognition error:", err);

    recognition.start();
    return () => recognition.stop();
  }, []);

  // 🎵 Volume detection for wiggles
  useEffect(() => {
    async function initMic() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;

        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.fftSize);

        function detectVolume() {
          analyser.getByteTimeDomainData(dataArray);

          let sumSquares = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const normalized = (dataArray[i] - 128) / 128;
            sumSquares += normalized * normalized;
          }

          const rms = Math.sqrt(sumSquares / dataArray.length);
          const newVolume = rms * 20;
          setVolume(newVolume.toFixed(2));

          if (newVolume > 0.6 && status === "listening") {
            setStatus("waving");
            setTimeout(() => setStatus("listening"), 1000);
          }

          requestAnimationFrame(detectVolume);
        }

        detectVolume();
      } catch (err) {
        console.error("Mic error:", err);
      }
    }
    initMic();
  }, [status]);

  const petMap = {
    listening: "😺",
    waving: "😺👋",
    hiding: "🙀",
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>🎤 Voice Pet</h1>

      {/* Pet */}
      <div style={styles.petContainer}>
        <AnimatePresence mode="wait">
          <motion.span
            key={status}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            transition={{ duration: 0.5 }}
            style={styles.pet}
          >
            {petMap[status]}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Speech bubble */}
      {speechText && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={styles.speechBubble}
        >
          {speechText}
        </motion.div>
      )}

      {/* Volume bar */}
      <div style={styles.barContainer}>
        <motion.div
          animate={{ width: `${Math.min(volume * 100, 100)}%` }}
          transition={{ duration: 0.2 }}
          style={styles.barFill}
        ></motion.div>
      </div>

      <p style={styles.text}>Volume: {volume}</p>
      <p style={styles.text}>Status: {status}</p>

      {/* Manual voice test */}
      <button onClick={() => petSpeak("Testing one two three! I can talk!")} style={styles.button}>
        🔊 Test Pet Voice
      </button>
    </div>
  );
}

// 📱 Responsive styles
const styles = {
  container: {
    textAlign: "center",
    padding: "5vh 2vw",
    fontFamily: "sans-serif",
    color: "#fff",
    background: "#111",
    minHeight: "100vh",
    boxSizing: "border-box",
  },
  title: {
    fontSize: "clamp(1.5rem, 4vw, 3rem)", // scales with window
  },
  petContainer: {
    margin: "20px auto",
  },
  pet: {
    fontSize: "clamp(4rem, 15vw, 10rem)", // scales with window
    display: "inline-block",
  },
  speechBubble: {
    display: "inline-block",
    background: "#fff",
    color: "#111",
    padding: "10px 15px",
    borderRadius: "20px",
    margin: "10px auto",
    maxWidth: "80%",
    fontSize: "clamp(1rem, 2vw, 1.5rem)",
  },
  barContainer: {
    width: "80%",
    maxWidth: "400px",
    height: "20px",
    margin: "20px auto",
    background: "#333",
    borderRadius: "10px",
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    background: "#ff69b4",
  },
  text: {
    fontSize: "clamp(0.8rem, 2vw, 1rem)",
    margin: "5px 0",
  },
  button: {
    marginTop: "20px",
    padding: "10px 20px",
    borderRadius: "8px",
    border: "none",
    background: "#ff69b4",
    color: "#fff",
    fontSize: "clamp(1rem, 2vw, 1.2rem)",
    cursor: "pointer",
  },
};

export default App;
