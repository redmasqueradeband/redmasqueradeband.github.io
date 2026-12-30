// Red Masquerade – EPK content. Edit links, emails, members, videos and merch here.
  const LINKS = {
    instagram: "https://www.instagram.com/redmasquerade_band/",
    facebook:  "https://www.facebook.com/RedMasqueradeOFFICIAL",
    spotify:   "https://open.spotify.com/artist/3tTzLQoYcD6D0aXv7kHALu"
  };

  // Email addresses are stored encoded (Base64 of the reversed address) so that scrapers
  // searching files for "name@domain" find nothing. The page decodes them and shows them
  // only when the Merch / Contacts sections come into view.
  // To encode a new address, open the browser console and run:
  //   btoa([..."name@example.com"].reverse().join(""))
  const EMAILS = {
    band:    "bW9jLmxpYW1nQGRuYWJlZGFyZXVxc2FtZGVy",   // band / merch
    booking: "bW9jLnljbmVnYW5va2NvckBnbmlrb29i",       // Rock On Agency – booking
    press:   "bW9jLnljbmVnYW5va2NvckBzc2VycA=="          // Rock On Agency – press office
  };

  const AGENCY = {
    name: "Rock On Agency",
    url:  ""         // agency website (optional)
  };

  // Members: photo in assets/members/ (3:4)
  const MEMBERS = [
    { name:"Marika", role:"Vocals", photo:"assets/members/marika.jpg" },
    { name:"Davide", role:"Guitars", photo:"assets/members/davide.jpg" },
    { name:"Gaetano", role:"Bass", photo:"assets/members/gaetano.jpg" },
    { name:"Danio", role:"Drums", photo:"assets/members/danio.jpg" }
  ];

  // YouTube video IDs (the part after "v=")
  // thumb (optional): a still saved in assets/videos/, e.g. "assets/videos/blind.jpg".
  // The player is loaded from YouTube only when the visitor presses play.
  const VIDEOS = [
    { title:"Blind",        id:"jZbNS_TaNm0", thumb:"assets/videos/blind.jpg" },
    { title:"Drones",       id:"al9LnVkZ4SQ", thumb:"assets/videos/drones.jpg" },
    { title:"Black Clouds", id:"", soon:"Out 8 January 2027" }
  ];

  // Merch: photo in assets/merch/. price is optional ("" hides it).
  const MERCH = [
    { name:"Stickers", price:"", photos:["assets/merch/stickers-1.jpg","assets/merch/stickers-2.jpg","assets/merch/stickers-3.jpg","assets/merch/stickers-4.jpg"] },
    { name:"CD",       price:"", photos:["assets/merch/cd-1.jpg","assets/merch/cd-2.jpg","assets/merch/cd-3.jpg","assets/merch/cd-4.jpg"] },
    { name:"T-shirt",  price:"", photos:["assets/merch/tshirt-1.jpg","assets/merch/tshirt-2.jpg","assets/merch/tshirt-3.jpg","assets/merch/tshirt-4.jpg"] }
  ];
