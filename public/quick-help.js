// Small, deterministic answers while the visitor's local language model is unavailable.
// This is not a language model and never invents an answer for an unknown question.
export const QUICK_HELP_LIMIT = 5;

const definitions = new Map([
  ['ai', 'AI is software that can recognize patterns and produce useful outputs, such as text, images, or predictions.'],
  ['artificial intelligence', 'Artificial intelligence is software that learns patterns from data to perform tasks such as answering questions or recognizing images.'],
  ['generative ai', 'Generative AI creates new text, images, audio, or other content from patterns learned during training.'],
  ['local ai', 'Local AI runs its model on your own device. The model must download first, then your browser can generate answers without sending chat prompts to an AI server.'],
  ['machine learning', 'Machine learning trains a system on examples so it can make predictions or generate outputs for new inputs.'],
  ['html', 'HTML gives a web page its structure: headings, paragraphs, links, forms, and other content.'],
  ['css', 'CSS controls how a web page looks, including colors, spacing, and layout.'],
  ['javascript', 'JavaScript adds behavior to web pages, such as responding to clicks and updating content.'],
  ['webgpu', 'WebGPU lets a web page use a compatible graphics chip for computation. ThinkBro uses it to run Qwen locally when available.'],
  ['an api', 'An API is a defined way for one program to request data or actions from another program.'],
  ['a browser', 'A browser opens web pages and runs their HTML, CSS, and JavaScript.'],
  ['photosynthesis', 'Photosynthesis is how plants use sunlight to turn water and carbon dioxide into sugars, releasing oxygen.'],
  ['gravity', 'Gravity is the attraction between objects with mass. It keeps us on Earth and holds planets in orbit.'],
  ['the water cycle', 'The water cycle moves water through evaporation, condensation, precipitation, and collection.']
]);

function mathAnswer(input) {
  const cleaned = input.replace(/^(?:what is|what's|calculate|solve)\s+/i, '').replace(/[?=\s]+$/g, '').trim();
  const match = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*(\+|\-|\*|×|\/|÷)\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const left = Number(match[1]), right = Number(match[3]);
  if ((match[2] === '/' || match[2] === '÷') && right === 0) return 'Division by zero is undefined.';
  const result = match[2] === '+' ? left + right : match[2] === '-' ? left - right : match[2] === '*' || match[2] === '×' ? left * right : left / right;
  return Number.isFinite(result) ? `${cleaned} = ${Number(result.toPrecision(12))}` : null;
}

export function quickHelp(input, options = {}) {
  const question = String(input || '').trim();
  const used = Math.max(0, Number(options.used) || 0);
  const mode = options.mode || 'chat';
  const download = 'Download the local Qwen model for fuller answers. It runs on your device after the first download.';
  if (used >= QUICK_HELP_LIMIT) return { answer: `Quick Help's ${QUICK_HELP_LIMIT} short replies in this chat are used. ${download}`, needsModel: true, counted: false };
  if (question.length > 180 || question.split(/\s+/).length > 24) return { answer: `That needs a longer answer. ${download}`, needsModel: true, counted: false };
  const clean = question.toLowerCase().replace(/[?!.,]+$/g, '').replace(/\s+/g, ' ').trim();
  const math = mathAnswer(question);
  if (math) return { answer: math, needsModel: false, counted: true };
  if (/^(hi|hello|hey|good morning|good evening)$/.test(clean)) return { answer: 'Hi! Ask me a short question while Qwen downloads, or use App Maker, Game Maker, or Video Studio now.', needsModel: false, counted: true };
  if (/^(thanks|thank you|thx)$/.test(clean)) return { answer: 'You’re welcome.', needsModel: false, counted: true };
  if (/^(who are you|what are you|what is thinkbro)$/.test(clean)) return { answer: 'I’m ThinkBro, made by Jazib. Quick Help answers a few short questions instantly; Qwen gives open-ended answers once it downloads on your device.', needsModel: false, counted: true };
  if (/^(what can you do|help|how can you help)$/.test(clean)) return { answer: 'I can answer questions, write code with a local model, make small apps and games, create animated videos, and search Wikipedia in Research mode.', needsModel: false, counted: true };
  if (/^(how do i (download|install) (the )?model|why (is|does) (the )?model (downloading|need to download))$/.test(clean)) return { answer: 'Choose a model in the sidebar and press Download local model. The first download can take time; the browser caches files for later visits.', needsModel: false, counted: true };
  if (/^(what time is it|what is the time)$/.test(clean)) return { answer: `Your device time is ${new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date())}.`, needsModel: false, counted: true };
  if (/^(what is (today's|the) date|what day is it)$/.test(clean)) return { answer: `Your device date is ${new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(new Date())}.`, needsModel: false, counted: true };
  const definition = clean.match(/^(?:what is|what's|explain|define)\s+(.+)$/)?.[1];
  if (definition && definitions.has(definition)) return { answer: definitions.get(definition), needsModel: false, counted: true };
  if (mode === 'code' && /^(?:write|show|give me)\s+(?:a\s+)?hello world\s+(?:in\s+)?(javascript|python)$/.test(clean)) {
    const language = clean.endsWith('python') ? 'python' : 'javascript';
    return { answer: language === 'python' ? '```python\nprint("Hello, world!")\n```' : '```javascript\nconsole.log("Hello, world!");\n```', needsModel: false, counted: true };
  }
  return { answer: `Quick Help has no reliable short answer for this question. ${download}`, needsModel: true, counted: false };
}
