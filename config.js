/* ====================================================================
   config.js  —  YAHAN SE SAB KUCH CUSTOMIZE KAREIN
   --------------------------------------------------------------------
   Website ka saara text (titles, buttons, hints, letter, captions,
   footer …), GIF links, password aur music file —
   sab isi ek file mein hai. Baaki files (app.js, style.css …) ko
   chhedne ki zaroorat nahi.

   Tips:
   • Text ko '' (single quotes) ya "" ke andar hi rakhein.
   • Agar text ke andar ' aaye to usse \' likhein ya "" use karein.
   • Emoji seedha likh sakte hain.
   • Titles chhote rakhein — bohat lamba title chhota hokar fit hota hai.
==================================================================== */
window.CONFIG = {

  /* ---------------- SETTINGS ---------------- */
  settings: {
    password: '0725',                            // Memories se pehle wala 4-digit password
    musicFile: 'song.mp3',                       // background music (root folder mein)
    musicVolume: 0.6,                            // 0 se 1 tak
    photoMax: 12,                                // media/1.png … media/12.png tak dhoondta hai
    keepEmoji: true,                             // false = message text se emoji hata do
    date: { day: 1, month: 12 }                  // intro ki date reel yahan par ruki hai (01 December)
  },

  /* ---------------- GIF LINKS ---------------- */
  gifs: {
      hero: 'https://media.tenor.com/G7vfbumehEIAAAAj/bubu-bubu-dudu.gif',
      rose: 'https://media.tenor.com/hqNhzsaWr5AAAAAj/dudu-rose-bubu-dudu-gift.gif',
      secret: 'https://block.youtest.me/static/assets/img/ques_images/9/5.webp',
      girl: 'https://block.youtest.me/static/assets/img/user/name/female.webp',
      no: 'https://media.tenor.com/CGH15OxP5wgAAAAj/dudu-cure-dudu-cute.gif',
      yes: 'https://stickerly.pstatic.net/sticker_pack/KIApqOGTYbBiNvtl3VPxg/GYTFL3/29/-917688631.webp',
      h1: 'https://media.tenor.com/F9Q3thp6tzUAAAAj/bubu-bubu-dudu.gif',
      h2: 'https://media.tenor.com/wpnr4STeVPwAAAAj/dudu-flow-kiss-cute-dudu.gif',
      h3: 'https://block.youtest.me/static/assets/img/ques_images/12/header.webp',
      love: 'https://media.tenor.com/N-J4Str0DSEAAAAj/dudu-bubu-dudu-love.gif',
      forever: 'https://stickerly.pstatic.net/sticker_pack/KIApqOGTYbBiNvtl3VPxg/GYTFL3/29/-887125700.webp',
      promise: 'https://s3.getstickerpack.com/storage/uploads/sticker-pack/bubu-dudu-3/sticker_5.gif?0b20a73908324c38f759d800a61e4c62&d=200x200',
      dance: 'https://media.tenor.com/16JLRwPfDfAAAAAj/dudu-bubu-dancing-so-cute.gif',
      lock: 'https://media.tenor.com/CvQBk1i3RnMAAAAj/bubu-bubu-dudu.gif'
    },

  /* ---------------- TEXTS ---------------- */
  text: {

    pageTitle: 'Happy Birthday Fazila',   // browser tab ka naam
    tapContinue: 'Tap to continue',              // chhota "tap to continue" hint (kayi screens par)

    /* 0. Pehli black screen */
    gate: {
      line1: 'Dear Fazila',
      line2: 'A Surprise For You',
      button: 'Tap To Start'
    },

    /* 2. Happy Birthday screen */
    hero: {
      eyebrow: '01 December',
      title1: 'Happy Birthday',
      title2: 'Fazila',
      button: 'Start Birthday Wishes'
    },

    /* 3. Cake */
    cake: {
      askTitle: 'Cut Your Cake My Birthday Girl 😘',
      doneTitle: 'Happy Birthday To You Merii Shehzadi',
      hint: 'Drag the knife anywhere · tap it to cut',
      knifeTag: 'Tap',                           // knife ke upar chhota label
      knifeAria: 'Drag the knife, tap it to cut the cake',
      cakeName: 'FAZILA'                           // cake ke upar likha naam
    },

    /* 4. Envelope + Letter */
    envelope: {
      title: 'You Have A Letter',
      hint: 'Tap anywhere to open',
      sealText: 'Happy Birthday',                // lifafay ke andar jhalakta kagaz
      labelTo: 'For Fazila',
      labelFrom: 'From Hamza'
    },
    letter: {
      heading: 'Happy Birthday',                 // letter page ka title
      next: 'Next',
      /* letter ke paragraphs (letter-by-letter type hote hain) */
      paragraphs: [
      'Happy birthday to You Meri Paari Shehzadi 🫀🙈🌙Meri Fazila Merii Titli 😘🦋 Meri Sweeto Merii Chanda Merii Guriya Merii Mano Meriii Ladli Shehzadii Merii Pinki Merii Piyari Ankoun Wali Merii Kali Churiyon Walii Merii Jana Mery Chand K Tykry Merii Life Line Merii Piyari Sii Jaaan 😘 From Your Hamza.',
      'Hamza Loves You Soo Much 💯 Fazila Oy Aj Tera Birthday Ha Yani K Aj Hamza K Liye Happiness Paida Kii Gaiii 🫀 Aj Hamza Ki Shehzadii Duniya Main Aiii Aj Mujhy Merii Shehzadii Mili 🙈💗 You are My Skooon My Shehzadii 🫠💞 My Sweetheart 😘',
      'Bs Tou Udass Na Howa Kr Fazila Oyy Tera Hamza Tujhy Happy Krny K Liye Khud Ko Bhii Qurbaan Kr Dy Gaa 🫠🤌🏻💞💯',
      'Main Sadqy Apnii Shehzadii K 😘😍 Once Again Happy Birthday Soo Much 😘 Paari Fazila G And Hamza Loves You Soo Much My Birthday Girl 😀 🎂💜🤌🏻'
    ],
      /* aakhri love note — LAST item automatically center + bold sign-off banta hai */
      note: ["YOU ARE MY SAFE PLACE, MY JAAN,💋 MY CUTE SHEHZADIIB, MY FAVOURITE PERSON 🫀🫂🌷YOU ARE THAT ONE PERSON WHO MAKES EVERYTHING FEEL A LITTLE LIGHTER. 🥹💗🦋 MY JAAN, YOUR PRESENCE IS LIKE A LITTLE HOME FOR MY HEART. 🏡🫀🌸YOU ARE MY CUTE JAAN,🥂👀 MY HAPPINESS, MY PEACE, MY SMILE AND MY FAVOURITE PERSON TO TALK TO. 🫂💞🌷WITH YOU,🫠🌻I CAN BE MYSELF,🌚🫀 LAUGH ABOUT SILLY THINGS AND JUST ENJOY THE LITTLE MOMENTS. 🥹🎀🦋MY JAAN, YOU ARE SO SPECIAL TO ME, MORE THAN WORDS CAN EVER EXPLAIN. 💗🫀 YOU ARE MY SAFE PLACE, MY CUTE JAAN,🌷😊 MY SWEETEST HAPPINESS AND ONE OF THE MOST BEAUTIFUL PARTS OF MY DAYS. 🌷🫂💓 LOVE YOU MY JAAN, MY CUTE JAAN, MY SAFE PLACE. 🥹🫀🦋🎀", "FAZILA HAMZA BEST RELATION FOREVER. 🌸💗🫂"]
    },

    /* 5. Secret keeper */
    secret: {
      title: 'You Are My Secret Keeper'
    },

    /* 6. Kiss question */
    kiss: {
      question: 'Fazila G 1 Kiss Milygi Kiaa',
      noButton: 'No',
      yesButton: 'Yes',
      onlyYes: 'You Have Only One Option "Yes"',  // No dabane ke baad wala button
      thanksTitle: 'Ufffffffffff Thank U Soo Much 🙈',
      next: 'Next'
    },

    /* 7. 3 Gifts */
    gifts: {
      title: '3 Gifts For You',
      hint: 'Tap a heart to open your gift',
      tapLabel: 'Tap',
      openedLabel: 'Opened',
      closeHint: 'Tap anywhere to close',
      /* har gift ke GIF ke upar wala text (1st, 2nd, 3rd) */
      captions: [
      'A Skoon Wala Hug From Hamza',
      'Main Iss Time Ap K Pass Nahii Lykin Phir Bhi Yeh Lain Flying Kissis 🙈 💯',
      'Mery Piyary Sy Phool K Liye Yeh Phool 🌹'
    ]
    },

    /* 8. Lock */
    lock: {
      title: 'Enter Our Special Password To Unlock Memories',
      hint: 'Hamara Special Number Hii Password Ha Ap Try Kro 🙈',
      wrong: 'Wrong Password! Ap Yaad Kro 4 Latters',
      tryAgain: 'Try Again',
      unlocked: 'Unlocked'
    },

    /* 9. Memories */
    memories: {
      eyebrow: 'Our',
      title: 'Memories',
      hint: 'Drag to explore · tap a photo',
      button: 'Tap to continue',
      closePhoto: 'tap to close'
    },

    /* 10. I Love U (particles) */
    iLoveYou: {
      eyebrow: 'From Hamza',
      word: 'I Love U',                          // particles se yeh likha banta hai (chhota rakhein)
      sub: 'Happy Birthday, Fazila'
    },

    /* 12. Ending */
    end: {
      eyebrow: 'From Hamza',
      title: 'Once Again Happy Birthday Too You Dear Fazila From Hamza',
      letter1: 'F',                              // F ♥ H  (dono ke naam ka pehla harf)
      letter2: 'H',
      forever: 'Sath Sath Forever',
      card1: 'Main Apko Happy Rakhny Ka Promise Krta Hon',
      card2: 'Thank You Sooo Much For Accepting All My Wishes 🤌🏻🫠👀💗',
      footerBefore: 'This Website Is Developed By',
      footerName: 'HJH',                         // bold dikhta hai
      footerAfter: 'Form Hamza To Her Birthday Girl',
      scrollHint: 'Scroll Down'                  // 5 sec scroll na karein to dikhta hai
    }
  }
};

document.title = window.CONFIG.text.pageTitle;
