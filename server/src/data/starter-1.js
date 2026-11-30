// Starter library, part 1 (public-domain classics). Every summary is original writing for this project.
// Covers come from the Open Library covers API; if one fails to load, the app shows a generated cover instead.
const cover = (isbn) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;

export default [
  {
    title: "Moby-Dick",
    coverUrl: cover("9780142437247"),
    author: "Herman Melville",
    publishedYear: 1851,
    pageCount: 635,
    genres: ["classic", "adventure", "philosophical"],
    theme: "A captain's obsession with revenge against a white whale drags his whole crew toward destruction — a story about how one person's fixation can swallow everyone around them.",
    keyPoints: [
      "Ishmael, a restless sailor, signs onto the whaling ship Pequod with his friend Queequeg.",
      "Captain Ahab lost his leg to the white whale Moby Dick and wants revenge above all else.",
      "Ahab turns a commercial voyage into a personal hunt and wins the crew over by force of will.",
      "Long chapters on whale anatomy and whaling are Melville's way of showing how little we really know.",
      "Starbuck, the first mate, sees the madness clearly but never quite stops it.",
    ],
    summary:
      "Ishmael goes to sea to shake off a dark mood. In New Bedford he shares a bed with Queequeg, a tattooed harpooner from the South Seas, and the two become close friends before joining the Pequod out of Nantucket.\n\nThe ship's captain, Ahab, stays hidden for days. When he finally appears on deck, standing on a leg carved from whale bone, he nails a gold coin to the mast and promises it to whoever first sights Moby Dick, the white whale that took his leg. The crew cheers; only Starbuck objects that taking revenge on an animal is blasphemy.\n\nThe voyage moves around the globe. Melville breaks off the story again and again for chapters on whale species, the whiteness of the whale, rope, blubber, and the gruesome work of processing a carcass. The Pequod meets other ships, and each encounter with Moby Dick they report is a warning Ahab ignores.\n\nAs they near the Pacific whaling grounds, omens pile up and Ahab grows more extreme, refusing even to help another captain search for his lost son.",
    spoilers:
      "The Pequod finds Moby Dick and chases him for three days. Ahab is caught by his own harpoon line and dragged under, the whale rams and sinks the ship, and every man dies except Ishmael, who floats on Queequeg's coffin until another ship rescues him.",
    verdict: "skim",
    verdictReason: "The story is gripping, but half the book is whaling digressions — read the first 40 chapters and the final chase.",
  },
  {
    title: "Pride and Prejudice",
    coverUrl: cover("9780141439518"),
    author: "Jane Austen",
    publishedYear: 1813,
    pageCount: 432,
    genres: ["classic", "romance", "satire"],
    theme: "Two proud, quick-to-judge people have to see past first impressions — and their own egos — before they can find each other.",
    keyPoints: [
      "Elizabeth Bennet is clever and witty; Mr Darcy is rich, reserved and comes across as arrogant.",
      "The Bennet family's five daughters need good marriages because the estate passes to a male cousin.",
      "Darcy's first proposal is insulting, and Elizabeth turns him down flat.",
      "A letter from Darcy forces Elizabeth to admit she misjudged him.",
      "Austen's real target is social snobbery and marriage as a financial deal.",
    ],
    summary:
      "When wealthy Mr Bingley rents a nearby estate, Mrs Bennet sees a husband for one of her daughters. Bingley falls for gentle Jane, the eldest, while his friend Mr Darcy snubs Elizabeth at a ball, and she decides she dislikes him.\n\nElizabeth's opinion hardens when the charming officer Wickham tells her Darcy cheated him out of an inheritance. Meanwhile Bingley leaves suddenly, breaking Jane's heart, and Elizabeth suspects Darcy had a hand in it.\n\nVisiting her friend Charlotte — who has married the ridiculous clergyman Mr Collins for security — Elizabeth meets Darcy again. He proposes, saying he loves her against his better judgement because her family is beneath him. She refuses and accuses him of ruining Jane's happiness and wronging Wickham.\n\nDarcy answers in a letter: he separated Bingley and Jane because he truly thought Jane didn't care, and Wickham is a liar who tried to elope with Darcy's fifteen-year-old sister for her money. Elizabeth realises how badly her pride and prejudice have misled her.",
    spoilers:
      "Elizabeth's youngest sister Lydia runs off with Wickham, threatening the whole family's reputation. Darcy secretly finds them and pays Wickham to marry her. Learning this, Elizabeth's feelings change completely. Bingley returns and marries Jane, and Darcy proposes again — this time humbly — and Elizabeth accepts.",
    verdict: "read",
    verdictReason: "The plot is simple; the pleasure is Austen's dialogue and humour, which a summary can't give you.",
  },
  {
    title: "Frankenstein",
    coverUrl: cover("9780141439471"),
    author: "Mary Shelley",
    publishedYear: 1818,
    pageCount: 280,
    genres: ["classic", "horror", "science fiction"],
    theme: "A scientist creates life and then abandons it, and the rejected creature turns to revenge — a book about responsibility for what we make.",
    keyPoints: [
      "Victor Frankenstein builds and brings to life a creature, then flees in horror at what he's done.",
      "The creature is intelligent and gentle at first, but everyone who sees him reacts with fear.",
      "He teaches himself to read and speak by secretly watching a family.",
      "Rejected by everyone, including his maker, he becomes violent.",
      "The real monster is arguably Victor's neglect, not the creature.",
    ],
    summary:
      "An Arctic explorer, Robert Walton, rescues a half-frozen man from the ice. The man is Victor Frankenstein, and he tells Walton his story as a warning.\n\nAs a student, Victor became obsessed with discovering the secret of life. Working alone, he assembled a body from parts and brought it to life — but the moment it opened its eyes he was disgusted and ran away. The creature disappeared.\n\nMonths later Victor's young brother is murdered and a family servant is wrongly executed for it. In the mountains the creature finds Victor and tells his side: he wandered alone, was attacked by villagers, and hid beside a cottage where he learned language by watching a poor family. When he finally showed himself, they drove him out.\n\nThe creature admits he killed Victor's brother out of rage at his maker. He demands that Victor build him a female companion, promising they'll vanish forever. Victor agrees, then destroys the half-finished female, and the creature swears: \"I will be with you on your wedding night.\"",
    spoilers:
      "The creature kills Victor's best friend Clerval and then Elizabeth, Victor's bride, on their wedding night. Victor chases him to the Arctic, where he dies on Walton's ship. The creature appears, grieves over his maker, and leaves to destroy himself.",
    verdict: "skim",
    verdictReason: "Short and powerful, but the frame story drags; the creature's own chapters (11–16) are the part worth reading.",
  },
  {
    title: "The Great Gatsby",
    coverUrl: cover("9780743273565"),
    author: "F. Scott Fitzgerald",
    publishedYear: 1925,
    pageCount: 180,
    genres: ["classic", "literary fiction", "tragedy"],
    theme: "A self-made millionaire builds his whole life around winning back a woman from his past — a story about the American Dream and how money can't buy back time.",
    keyPoints: [
      "Narrator Nick Carraway moves next door to the mysterious, fabulously rich Jay Gatsby.",
      "Gatsby throws huge parties hoping Daisy Buchanan, his lost love and Nick's cousin, will appear.",
      "Daisy is married to Tom, a wealthy, brutish man who is having an affair.",
      "Gatsby's fortune comes from bootlegging, and his polished past is invented.",
      "Old money closes ranks; Gatsby's dream was never really reachable.",
    ],
    summary:
      "In the summer of 1922 Nick Carraway rents a small house on Long Island beside Gatsby's mansion. Across the bay live his cousin Daisy and her husband Tom Buchanan, who openly keeps a mistress, Myrtle, in the city.\n\nNick learns that Gatsby and Daisy were in love five years earlier, before Gatsby went to war without money. Everything since — the fortune, the mansion, the parties — has been aimed at getting her back. Gatsby asks Nick to arrange a meeting, and the affair begins again.\n\nTom grows suspicious. On a sweltering afternoon in a New York hotel he confronts Gatsby, exposing his criminal business. Daisy wavers and cannot say she never loved Tom. Gatsby's dream begins to crack.",
    spoilers:
      "Driving home, Daisy hits and kills Myrtle with Gatsby's car; Gatsby takes the blame. Tom tells Myrtle's husband the car was Gatsby's, and he shoots Gatsby and then himself. Almost nobody comes to Gatsby's funeral, Daisy and Tom move away, and Nick returns to the Midwest disillusioned.",
    verdict: "read",
    verdictReason: "Under 200 pages and the prose is the point — it's quicker to read than to argue about skipping.",
  },
  {
    title: "Crime and Punishment",
    author: "Fyodor Dostoevsky",
    publishedYear: 1866,
    pageCount: 671,
    genres: ["classic", "psychological", "philosophical"],
    theme: "A poor student convinces himself that murder can be justified for a greater good, then is torn apart by guilt — the mind's own punishment is worse than the law's.",
    keyPoints: [
      "Raskolnikov, a broke ex-student in St Petersburg, kills a greedy pawnbroker and, unexpectedly, her sister.",
      "His theory: 'extraordinary' people have the right to step over moral lines.",
      "Guilt makes him feverish, paranoid and cruel to the people who care about him.",
      "The detective Porfiry suspects him and plays a patient psychological game.",
      "Sonya, a young woman forced into prostitution, shows him a path to confession and redemption.",
    ],
    summary:
      "Raskolnikov has dropped out of university and lives in a tiny garret, sick with poverty and pride. He has developed a theory that great men like Napoleon are above ordinary morality, and to test whether he is one of them he murders an old pawnbroker with an axe. Her gentle sister walks in and he kills her too.\n\nHe takes little money and falls into a fever. Over the following weeks he swings between hiding his crime and almost confessing it. His mother and sister arrive in the city, his sister engaged to a calculating older man, and Raskolnikov drives the fiancé away.\n\nHe befriends the family of a drunken clerk, Marmeladov, and his daughter Sonya, who sells herself to keep her stepmother and siblings alive. Her faith and humility fascinate him.\n\nThe investigator Porfiry Petrovich has read Raskolnikov's article on 'extraordinary men' and draws him into long, cat-and-mouse conversations, never quite accusing him.",
    spoilers:
      "Raskolnikov confesses the murders to Sonya, who begs him to give himself up. He finally confesses to the police and is sentenced to eight years in Siberia. Sonya follows him there. Only in prison, in the epilogue, does he begin to genuinely change and accept her love.",
    verdict: "skim",
    verdictReason: "Brilliant but long and repetitive in the middle; read Parts 1 and 6 plus the Porfiry scenes.",
  },
  {
    title: "Dracula",
    coverUrl: cover("9780141439846"),
    author: "Bram Stoker",
    publishedYear: 1897,
    pageCount: 418,
    genres: ["classic", "horror", "gothic"],
    theme: "A group of friends band together to stop an ancient vampire from spreading through Victorian London — modern knowledge versus old evil.",
    keyPoints: [
      "Told entirely through diaries, letters and newspaper clippings.",
      "Solicitor Jonathan Harker travels to Transylvania and realises his client is a prisoner-keeping monster.",
      "Dracula ships himself to England and preys on Lucy Westenra.",
      "Professor Van Helsing leads the hunt with garlic, crucifixes and stakes.",
      "Mina Harker's organisation of the evidence is what makes the hunt possible.",
    ],
    summary:
      "Jonathan Harker travels to Count Dracula's castle to arrange the Count's purchase of a London house. The Count is courteous but strange — no reflection, never eats — and Jonathan soon realises he is a prisoner, nearly falling victim to three vampire women before escaping.\n\nMeanwhile in England, Jonathan's fiancée Mina visits her friend Lucy, who has three suitors. A ship runs aground in a storm with its crew dead and only a large dog seen leaping ashore. Lucy begins sleepwalking and grows pale and weak.\n\nDr Seward, one of Lucy's suitors, calls in his old teacher, Abraham Van Helsing, who recognises vampire attacks. Despite blood transfusions and garlic flowers, Lucy dies — and then rises as a vampire who stalks children at night. The men are forced to destroy her.",
    spoilers:
      "Dracula attacks Mina and forces her to drink his blood, creating a psychic link the hunters use to track him. They destroy his boxes of earth in London and chase him back to Transylvania, where Jonathan and Quincey Morris kill him at sunset just before he reaches his castle. Quincey dies of his wounds, and Mina is freed.",
    verdict: "skip",
    verdictReason: "You already know the story from pop culture, and the letter format makes the middle third drag.",
  },
];
