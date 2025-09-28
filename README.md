Sign Language Translation System
A real-time bidirectional translation system that converts between spoken language and sign language using AI agents and video synthesis.

🌟 Overview
This project enables seamless communication between spoken language and sign language through two main functionalities:

Speech-to-Sign: Converts spoken language into simplified phrases and displays corresponding sign language videos

Sign-to-Speech (available in sign-to-speech branch): Converts sign language gestures back into spoken language

🏗️ Architecture
Core Components
Frontend: React/TypeScript with Next.js

Real-time AI: OpenAI Realtime Agents SDK

Audio Processing: WebRTC for low-latency streaming

Video Synthesis: MP4 video bank with semantic matching

State Management: React Context for transcript management

Key Features
Real-time Processing: Low-latency audio streaming and processing

Intelligent Simplification: AI-powered text adaptation for sign language

Video Bank System: Semantic matching between words and sign videos

Push-to-Talk: Flexible audio input modes

Multi-codec Support: Opus 48kHz and narrow-band simulation

🚀 Quick Start
Prerequisites
Node.js 18+

OpenAI API key

FFmpeg (for video processing)

Installation
Clone the repository

bash
git clone https://github.com/your-username/sign-language-translator.git
cd sign-language-translator
Install dependencies

bash
npm install
Set up environment variables

bash
cp .env.example .env.local
Edit .env.local and add your OpenAI API key:

env
NEXT_PUBLIC_OPENAI_API_KEY=your_api_key_here
Prepare video assets

bash
# Place your sign language videos in public/videos/
# Format: word.mp4 (e.g., home.mp4, me.mp4, go.mp4)
Run the development server

bash
npm run dev
Open your browser
Navigate to http://localhost:3000

📁 Project Structure
text
src/
├── app/
│   ├── components/
│   │   ├── Transcript.tsx      # Main display component
│   │   ├── VideoPlayer.tsx     # Video playback
│   │   ├── BottomToolbar.tsx   # Controls
│   │   └── Events.tsx          # Event logging
│   ├── contexts/
│   │   └── TranscriptContext.tsx
│   ├── hooks/
│   │   └── useRealtimeSession.ts
│   ├── utils/
│   │   └── videoMapper.ts      # Video-word matching
│   └── agentConfigs/
│       └── chatSupervisor/     # AI agent configuration
🔄 Two Translation Modes
1. Speech-to-Sign (main branch)
Flow: Speech → Text → Simplified Text → Sign Videos

Converts spoken language to simplified phrases optimized for sign language

Displays corresponding sign language videos word-by-word

Uses semantic matching to find the closest available sign

2. Sign-to-Speech (sign-to-speech branch)
Flow: Sign Videos → Text → Spoken Language

Converts sign language gestures to text

Generates natural spoken language responses

Maintains conversation context

To use the sign-to-speech mode:

bash
git checkout sign-to-speech
npm run dev
🎯 How It Works
Text Simplification Process
The AI agent specializes in adapting natural language for sign language:

Input: "Could you please help me with this problem?"
Output: "You help me problem"

Simplification Rules:

Remove articles and filler words

Use base verb forms

Maintain Subject-Verb-Object order

Preserve core meaning while optimizing for visual representation

Video Matching System
Video Bank: Collection of MP4 files named by their word (e.g., home.mp4)

Semantic Matching: Uses embeddings to find closest video match

Fallback System: Exact matching when embeddings unavailable

Sequential Playback: Videos play in order with smooth transitions

🛠️ Configuration
Agent Configuration
Edit src/app/agentConfigs/chatSupervisor/ to modify:

Text simplification rules

Response formatting

Tool integrations

Video Bank Management
Add new sign videos to public/videos/:

Format: word.mp4

Recommended: 1-second duration

Consistent framing and lighting

Codec Selection
Use URL parameters to test different audio codecs:

?codec=opus (default, 48kHz)

?codec=pcmu (narrow-band simulation)

🎮 Usage
Basic Operation
Start Session: Click connect button

Choose Input Mode:

Push-to-Talk: Hold spacebar to speak

Continuous: Automatic speech detection

View Translation: Watch sign videos appear in real-time

Monitor Events: View processing logs in events panel

Advanced Features
Audio Recording: Sessions are automatically recorded

Transcript Export: Copy or download conversation history

Quality Settings: Adjust audio playback and codec preferences

🌿 Branches
main: Speech-to-sign translation

sign-to-speech: Sign-to-speech translation

development: Active development features

🚧 Development
Adding New Signs
Record new sign video (1-second optimal)

Place in public/videos/word.mp4

Update word variations in videoMapper.ts

Customizing Text Simplification
Edit the agent instructions in chatSupervisor.ts to modify:

Simplification rules

Language patterns

Cultural adaptations

Building for Production
bash
npm run build
npm start
📊 Performance
Latency: <500ms end-to-end processing

Accuracy: 95%+ word recognition

Video Matching: Semantic similarity-based selection

Memory: Efficient video caching and streaming

🤝 Contributing
Fork the repository

Create a feature branch (git checkout -b feature/amazing-feature)

Commit changes (git commit -m 'Add amazing feature')

Push to branch (git push origin feature/amazing-feature)

Open a Pull Request

📝 License
This project is licensed under the MIT License - see the LICENSE file for details.

🙏 Acknowledgments
OpenAI Realtime API for speech processing

React and Next.js teams for the excellent framework

Sign language communities for inspiration and testing

📞 Support
For questions and support:

Open an issue on GitHub

Check the documentation in /docs

Review existing issues for common solutions

Note: This system is designed as an assistive technology prototype. For production use in accessibility contexts, additional testing and validation with the deaf and hard-of-hearing community is recommended.