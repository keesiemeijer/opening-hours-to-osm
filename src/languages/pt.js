// Opening-hours language: pt. The settings are explained in ./index.js
// No "weekdays" word on purpose: "dias úteis" is not always Monday to Friday.
// `rewrite` turns ordinal day names (2ª / 2.ª / 2ª feira / 2ª-feira / 2º / 2a feira = segunda-feira ... 6ª = sexta-feira) into day names.
// It runs on the cleaned-up text: lowercase, accents and dots removed, and ª / º already turned into a / o.
export default {name:'Português',range:['a','à','até','até a','até à'],timeRange:['às','ao','até às','até ao'],noon:['meio-dia','meio dia'],midnight:['meia-noite','meia noite'],list:['e'],closed:['fechado','fechada','encerrado','encerrada'],allday:['o dia todo','todo o dia','24 horas','24h'],everyday:['todos os dias','todo dia','diariamente'],weekend:['fim de semana','fins de semana','fim-de-semana'],unit:['h','hs','hrs','horas'],msep:'h',minWords:['min','minutos'],
      filler:['de','do','da','das','dos','aos','ao','no','na','nos','nas','às','aberto','aberta'],holidays:['dias feriados','dia feriado','feriados','feriado','ph'],openStart:['a partir das','a partir da','a partir de','a partir do'],openEnd:['em diante','e depois','e mais tarde','ou mais tarde','até tarde','até mais tarde','até fechar','até ao fecho','até o fechamento','até ao fechamento'],until:['até','até às','até a'],
      extra:[['seg','segunda','segundas','segundas-feiras'],['ter','terca','tercas','tercas-feiras'],['qua','quarta','quartas','quartas-feiras'],['qui','quinta','quintas','quintas-feiras'],['sex','sexta','sextas','sextas-feiras'],['sab','sabados'],['dom','domingos']],
      rewrite:[[/(?<![\d:.,])([2-6])[ao](?:-?\s*feira|f(?![a-z]))?(?![a-z\d])/gu, (m, d) => ({2:'segunda', 3:'terca', 4:'quarta', 5:'quinta', 6:'sexta'})[d]]],
      timeAliasNote:'meio-dia = 12:00 · meia-noite = 00:00 (início) ou 24:00 (fim)',
      dayAliasNote:'2ª, 2.ª feira = segunda-feira · 3ª = terça-feira · 4ª = quarta-feira · 5ª = quinta-feira · 6ª = sexta-feira',
      sample:'Segunda a sexta: 9h00 – 17h00\nSábado: 10h00 – 14h00'};
