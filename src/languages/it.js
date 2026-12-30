// Opening-hours language: it. The settings are explained in ./index.js
// Left out on purpose: "feriali" / "giorni feriali" (usually includes Saturday, so not always Monday to Friday) and "prefestivi" (the day before a holiday).
// Bare hours ("dalle 9 alle 18") are rejected like in every language: write 9:00 or 9h.
export default {name:'Italiano',range:['a','al','fino a','fino al','fino alle'],timeRange:['alle'],list:['e','ed'],closed:['chiuso','chiusa','chiusi','chiuse'],
      allday:['tutto il giorno','24 ore su 24','24 ore','h24','24h'],everyday:['tutti i giorni','ogni giorno'],weekend:['weekend','fine settimana','fine-settimana'],
      unit:['h'],
      filler:['dal','dalla','dai','dallo','il','lo','la','i','gli','le','di','del','della','dei','delle','nel','nella','nei','nelle','ore','orario','aperto','aperta','aperti','tutti','tutte'],
      holidays:['giorni festivi','giorno festivo','festivi','festivo','festività','ph'],
      openStart:['a partire dalle ore','a partire dalle','a partire da','dalle ore','dalle','da'],
      openEnd:['in poi','in avanti','e oltre','e dopo','fino a tardi','fino a chiusura','fino alla chiusura'],
      until:['fino a','fino al','fino alle'],
      noon:['mezzogiorno','mezzodì'],midnight:['mezzanotte'],timeAliasNote:'mezzogiorno = 12:00 · mezzanotte = 00:00 (inizio) o 24:00 (fine)',
      extra:[['lun'],['mar'],['mer'],['gio'],['ven'],['sab','sabati'],['dom','domeniche']],
      sample:'Da lunedì a venerdì: 9:00 – 17:00\nSabato: 10:00 – 14:00'};
