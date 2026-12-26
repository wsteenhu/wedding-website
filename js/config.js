// All site content lives here. Edit this file, not the HTML.
window.SITE = {
  names: "Nynke & Wouter",
  dateISO: "2027-04-03T11:15:00+02:00",
  dateText: "zaterdag 3 april 2027",
  city: "Amersfoort",

  // Apps Script web app URL (see the backend notes in the project files).
  rsvpUrl: "https://script.google.com/macros/s/AKfycbwLDlQBS5Q9kMlr9Rk94vhJuzA-QMK1XIlfMJB67Nu7g8QBOmxvEyh3pQIv3_LT1uCa/exec",
  rsvpDeadline: "2027-03-06", // last day to respond (inclusive)
  rsvpDeadlineText: "vóór 6 maart",
  showPhotos: false,   // set true after the wedding
  photosUrl: "",

  // Parts of the day. Guests only see the parts they are invited to.
  parts: {
    ceremonie: "Lunch en ceremonie",
    receptie: "Feestelijke borrel",
    diner: "Diner"
  },

  // Programme, places, opening line and contact come from the backend after the card password.

  story: [
    "In het voorjaar van 2024 gingen we vogels kijken in de Pyreneeën. Overal stonden klaprozen, en daar vroeg Wouter Nynke ten huwelijk.",
    "Die velden staan op de kaart, met de lammergier die we er zagen. Op 3 april trouwen we in Amersfoort, en we hopen dat je erbij bent."
  ],

  gift: {
    text: "We sparen voor een kunstwerk voor in huis. Een bijdrage daaraan vinden we het leukste cadeau.",
    payUrl: "", // e.g. a Tikkie or ING payment request
    payLabel: "Draag bij aan ons kunstwerk"
  },

  faq: [
    { q: "Mogen kinderen mee?", a: "Nee, we vieren deze dag met volwassenen. Hopelijk lukt het om oppas te regelen." },
    { q: "Wat trek ik aan?", a: "De dresscode is feestelijk: trek iets aan waar jij je goed en feestelijk in voelt. Dat kan een pak of jurk zijn, maar net zo goed je mooiste broek met een mooi shirt. Begin april kan het fris zijn, dus neem een jas of vest mee." },
    { q: "Ik wil iets doen of een speech geven", a: "Leuk! Meld het vooraf bij de ceremoniemeesters via wouterennynketrouwen@gmail.com. Zij houden het programma bij en zorgen dat alles past." },
    { q: "Ik heb een dieetwens of allergie", a: "Zet het in het antwoordformulier, dan geven wij het door aan de keuken.", meal: true },
    { q: "Ik kan toch niet meer komen", a: "Jammer! Zoek je naam opnieuw op en stuur een nieuw antwoord; het laatste antwoord telt. Is het vlak voor de bruiloft, mail dan ook even de ceremoniemeesters." }
  ],

  dresscode: "Feestelijk"
};
