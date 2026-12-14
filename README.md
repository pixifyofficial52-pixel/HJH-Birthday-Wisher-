# Birthday Website — Fazila 

React + Tailwind CSS + Font Awesome + Three.js (sab CDN se, **no build step, no npm**).
Titles: **Boldonse** · baaki text: **Fredoka**

## Files (sab root folder mein)

```
index.html   – page + CDN libraries
config.js    – ⭐ SAB TEXT / TITLES / GIF LINKS / PASSWORD / MUSIC YAHAN SE BADLEIN
style.css    – effects & animations
app.js       – React app (saari screens)
scene.js     – Three.js 3D (hearts, butterflies, balloons, bubbles, particle heart + "I Love U")
sound.js     – sound effects (Web Audio) + background music
fx.js        – realistic fireworks + confetti + tap ripple
song.mp3     – ⚠️ APNA GANA YAHAN RAKHEIN (root folder mein, naam bilkul song.mp3)
media/       – yahan apni photos rakhein: 1.png, 2.png, 3.png … (10-12 tak)
```

## Music

`song.mp3` ko root folder mein rakhein (index.html ke saath). Pehle "Tap To Start" tap par gana shuru hota hai aur loop hota rehta hai. Browser tab chhupne par pause ho jata hai.

## Lock (Memories se pehle)

Password **0725** hai — badalna ho to `app.js` ke top par `PASSWORD`. Agar `media/` mein photos nahi hain to lock + Memories dono skip ho jate hain.

## Photos (Memories section)

`media/` folder mein `1.png`, `2.png`, `3.png` … naam se photos daalein (max 12; `.jpg`/`.jpeg`/`.webp` bhi chalti hain).
Portrait/wallpaper photos best hain — poori photo dikhti hai, crop nahi hoti.
Agar `media/` mein koi photo na ho to Memories screen khud skip ho jati hai.

## Deploy (GitHub → Vercel)

1. GitHub par nayi repo banayein, saari files + `media` folder repo ke **root** mein upload karein.
2. vercel.com/new → repo import → Framework: **Other** → Build/Output khali → **Deploy**.

## Customise — sab kuch `config.js` mein

Sirf **`config.js`** kholein, baaki files ko chhedne ki zaroorat nahi:

- `settings` → password (0725), music file ka naam + volume, max photos, emoji on/off, intro wali date
- `gifs` → saare GIF links
- `text` → har screen ka title, button, hint, letter ke paragraphs, 3 gifts ke captions, lock ke messages, ending ke cards aur footer

Kisi screen ko seedha dekhna ho → `index.html#cake`, `#env`, `#kiss`, `#open`, `#lock`, `#memories`, `#iloveyou`, `#fly`, `#love`, `#end`

## Notes

- Browser sound sirf pehle tap ke baad allow karta hai — isi liye pehli black screen par "Tap To Start" hai (gana bhi wahin se shuru hota hai).
- `love` aur `end` screens light / pink / bubble theme mein hain; baaki dark cinematic.
- Internet chahiye (libraries + fonts + GIFs CDN/links se load hoti hain).

## Agar website black screen dikhaye

- Sab files (index.html, **config.js**, app.js, scene.js, fx.js, sound.js, style.css) **root folder** mein upload honi chahiye.
- Ab agar koi file load na ho ya error aaye to screen ke neeche laal box mein error likha aata hai — wahi mujhe bhej dein.
- `config.js` mein text `''` ke andar likhein; agar text ke andar `'` aaye to usse `\'` likhein (jaise `Hamza\'s`), warna file toot jati hai.
