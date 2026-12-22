import { initPage } from './shared/app.js';

initPage({
  "en": {
    "home": "Code tools",
    "title": "Code tools",
    "lead": "C# and Java code, one page per kind.",
    "objects": "Objects",
    "objects-d": "C# and Java classes from ready-made objects or your own.",
    "patterns": "Design patterns",
    "patterns-d": "Classic patterns, each starting with the problem it solves.",
    "structures": "Structures",
    "structures-d": "Building blocks for a domain model and its data access.",
    "algorithms": "Algorithms",
    "algorithms-d": "Common algorithms, with when not to write them yourself.",
    "connectors": "Connectors",
    "connectors-d": "Chat clients for cloud and local models.",
    "apis": "APIs",
    "apis-d": "Typed clients for free public APIs.",
    "architecture": "Architecture",
    "architecture-d": "One use case in five architectures."
  },
  "sv": {
    "home": "Code tools",
    "title": "Code tools",
    "lead": "C#- och Java-kod, en sida per typ.",
    "objects": "Objekt",
    "objects-d": "C#- och Java-klasser från färdiga objekt eller egna.",
    "patterns": "Designmönster",
    "patterns-d": "Klassiska mönster, vart och ett börjar med problemet.",
    "structures": "Strukturer",
    "structures-d": "Byggstenar för domänmodellen och dataåtkomsten.",
    "algorithms": "Algoritmer",
    "algorithms-d": "Vanliga algoritmer, och när du inte ska skriva dem själv.",
    "connectors": "Connectors",
    "connectors-d": "Chattklienter för modeller i molnet och lokalt.",
    "apis": "API:er",
    "apis-d": "Typade klienter för fria publika API:er.",
    "architecture": "Arkitektur",
    "architecture-d": "Ett användningsfall i fem arkitekturer."
  }
});

// Links shared before the pages were split (?t=repository) still work.
const id = new URLSearchParams(location.search).get('t');
const moved = { entity: 'structures', 'value-object': 'structures', repository: 'structures', result: 'structures', strategy: 'patterns', factory: 'patterns', observer: 'patterns', decorator: 'patterns', 'binary-search': 'algorithms', 'graph-search': 'algorithms', quicksort: 'algorithms', retry: 'algorithms' };
if (moved[id]) location.replace(`${moved[id]}/${location.search}`);
