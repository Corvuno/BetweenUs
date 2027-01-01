# Between Us — Deck Notes

The card text itself lives only in `questions.js` — that is the single source of truth for every category and card. This file holds what the app does not: the retired category names, the bench of parked cards, the house style, and the change log. Git history shows *that* a card changed; the bench and change log keep *why*.

✦ = spicy, non-gated · 🔞 = After Dark

---

## ARCHIVE — retired category names
*Not in play. Kept for the app in case a name is ever needed again.*
- **Pillow** — "Sex, thought about out loud" (reflective/analytical sex cards)
- **Flesh** — "The body in desire"
- **Blunt** — "Direct to a fault — the questions your friends ask three drinks in" (renamed to Bare)
- **Desire** — "Wanting, and being wanted"
- **Lens** — "How you perceive — what you notice, what you miss"
- **Abyss** — "The far room. For the ones who go further than most. Aftercare included." (retired 2026-10-18: it had no fun and no place of its own in the deck; three of its cards moved to Kink and Bare)

## BENCH — cards parked for later
*Cut but worth keeping — available if a slot ever opens.*
*2026-10-24 clean-up: 71 cards removed that were benched automatically under the old "bench every displaced card" rule (patches v6.68–v7.03) with no sign they were worth keeping, plus 7 reviewed and tossed as stale or weak. They stay in git history (commit before this note).*
- **Work** — "Which colleague taught you the most without ever meaning to?" (independently approved for Work 1 in a different session while this branch was still open; the collision was resolved by keeping this session's "office drama" card instead — see the merge note in the change log)
- **Spirit** — "Who are you overdue to thank — and what for?" (displaced from Spirit 7 in v6.86)
- **Warm** — "What do you love that you'd never have found on your own?" (the positive-technology angle, though it reads as discovery rather than tech; the framing suits Warm)
- **Deep** — "Quote the sentence that has kept you company for years."
- **Grief** — "Which grief do you carry that isn't yours?"
- **Life** — "Does your life feel like it's heading somewhere, or just happening?" (written for Wish 7, reads more like a Life card — flagged for a future Life slot rather than used here)
- **Romance** — "Is there a version of 'cheating' you don't actually think counts?" (approved, no slot yet — Romance is the likely home, already runs relationship rules and patterns)
- **Life** — "What's a small luxury that's become completely non-negotiable for you?" (a strong alternative for Life 8 in v6.74; kept 2026-10-24 when the card it was noted under was tossed)
- **Connect** — "Who has gotten closer to you than you were actually comfortable with — and how did you let it happen?" (boundaries angle; first parked pending a softer take because it read as consent territory; kept as it is, 2026-10-24)
- **Life** — "What happens on your daily commute that nobody else would notice?" (an alternative for Life 10 in the 2026-10-16 Life rework; fun too, but the public-transport card took the slot)
- **Flesh** — "Who have you had the most fun with in bed?" (written 2026-10-18 alongside the play card; the "not the best sex, the most fun" contrast was dropped from the draft, because the fun can be the best. Fulfils a need; no slot yet.)
- **Bare** — "How old were you the first time — and did it feel early, late, or right on time?" (written 2026-10-18 for Bare 10; the first first-time question that makes sense, kept for a later slot.)
- **Culture** — "Which cover version is better than the original?" (benched, round 2 2026-10-20)
- **Culture** — "Which video online have you watched more times than you'd admit?" (benched, round 2 2026-10-20)
- **Work** — "Who was the best boss you ever had — and what did they do that others didn't?" (benched, round 2 2026-10-20)
- **Friendship** — "What happened when friends from different parts of your life finally met?" (benched, round 3 2026-10-23)
- **Connect** — "Who left your life better than they found it?" (from Deep 4, below Deep's band; benched for Connect, round 5 2026-10-27)
- **Shadow** — "Name someone you used, and what you got out of it." (alternative for Shadow 9; benched, round 5 2026-10-27)
- **Carnal** — "What's a sound someone's made in bed that you still think about?" (from Carnal 6; benched, round 6 2026-10-29)
- **Flesh** — "Your hands on someone's body — where do they go first, and where do they linger?" (from Flesh 9; benched, round 6 2026-10-29)
- **Bare** — "Name the ex you'd go back to for one night." (alternative for Bare 9; benched, round 6 2026-10-29)
- **Quick** — "What do you always forget to buy?" (alternative for Quick 11; benched, round 7 2026-10-30)
- **Us: Friends** — "Describe me to someone who's never met me." (alternative for Us: Friends 10; benched, round 8 2026-10-31)
- **Us: Friends** — "Name the moment I surprised you most." (alternative for Us: Friends 10; benched, round 8 2026-10-31)
- **Roots** — "What did school teach you about your place that you're still unlearning?" (alternative for Roots 7; benched, global check 2026-11-02)
- **Roots** — "What did your grandparents live through that your family still carries?" (alternative for Roots 12; benched, global check 2026-11-02)
- **Attract** — "What do you find attractive that most people wouldn't put on a list?" (from an old version; benched, 2026-11-02)
- **Flesh** — "What's the most intimate thing someone can do that has nothing to do with sex?" (from an old version; benched, 2026-11-02)
- **Kink** — "What would surprise people most about what actually does it for you?" (from an old version; benched, 2026-11-02)
- **Flesh** — "What's the most spontaneous sexual experience you've ever had?" (from an old version; benched, 2026-11-02)
- **Flesh** — "Have you ever fallen for someone you were only supposed to sleep with?" (from an old version; benched, 2026-11-02)
- **Flesh** — "Is there a sexual experience you wish you could have again?" (from an old version; benched, 2026-11-02)
- **Flesh** — "The sexual experience that made you laugh the most — what happened?" (from an old version; benched, 2026-11-02)
- **Flesh** — "What's something you did sexually that was entirely out of character?" (from an old version; benched, 2026-11-02)
- **Flesh** — "What are the biggest differences between sex with love and sex purely from desire — for you?" (from an old version; benched, 2026-11-02)
- **Carnal** — "What are you like the morning after?" (from an old version; benched, 2026-11-02)
- **Flesh** — "Describe the most sexually charged moment of your life — what made it that?" (from an old version; benched, 2026-11-02)
- **Kink** — "In bed — are you where you want to be, or just where you always end up?" (from an old version; benched, 2026-11-02)
- **Kink** — "What turns you on that you don't fully understand?" (from an old version; benched, 2026-11-02)
- **Us: Intimate** — "Where's the best place we've ever had sex, and why there?" (alternative for Us: Intimate 1; benched, 2026-11-02)
- **Us: Intimate** — "What do you love about how we've changed in bed since the beginning?" (alternative for Us: Intimate 1; benched, 2026-11-02)
- **Bare** — "What's the most unlikely place you've met someone you ended up sleeping with?" (alternative for Bare 10; benched, long-cards round 2026-11-08)
- **Attract** — "Name the trait in someone's character that gets you every time, even when it shouldn't." (alternative for Attract 4; benched, audit round 1 (#184))
- **Self** — "Take away the one thing people know you for. Who's left?" (alternative for Self 11; benched, audit round 1 (#184))
- **Culture** — "Name the most beautiful thing people ever built that you've stood in front of." (alternative for Culture 5; benched, audit round 1 (#184))
- **Unwind** — "Which building or square near you do you go out of your way to walk past?" (written for Culture 5; a good Unwind card; benched, audit round 1 (#184))
- **Work** — "The dream about work that keeps coming back..." (alternative for Work 2; benched, audit round 1 (#184))
- **Roots** — "The fight your parents never finished, and the part of it you're still carrying..." (alternative for Roots 5; benched, audit round 1 (#184))
- **Body** — "The first sign of getting older you spotted on yourself, and what you did about it..." (alternative for Body 2; benched, outside card review (#184))
- **Family** — "A family gathering you'd pay to skip, and the one you'd never miss..." (alternative for Family 3; benched, outside card review (#184))
- **Past** — "The first place you lived on your own, and who you were in it..." (alternative for Past 1; benched, outside card review (#184))
- **Shadow** — "The credit you took that wasn't yours..." (alternative for Shadow 7; benched, outside card review (#184))
- **Attract** — "What catches your eye first in a person, before you've decided anything?" (alternative for Attract 10; benched, outside card review (#184))
- **Life** — "Unlock your phone: how many unread messages, and who has waited longest?" (alternative for Life 1; benched, outside card review (#184); close to retired question 35)
- **Home** — "What does your home sound like at night, and which sound would you miss?" (alternative for Home 8; benched, outside card review (#184))
- **Friendship** — "Which two friends of yours should never be seated next to each other?" (alternative for Friendship 5; benched, outside card review (#184))
- **Past or Warm** — "What can people still hear in you of where you come from?" (was Roots 2, too light for Roots; benched for Past or Warm (#184))
- **Attempts** — "When were you braver than you felt, and who noticed?" (alternative for Deep 7; benched for Attempts, outside card review (#184))

## WRITER BRIEFS — what each category is about

*Agreed 2026-10-13 to 2026-10-18. Every category gets two descriptions: the
short app line (in config.js) and this brief for whoever writes cards. The app line alone always
ends up too narrow and makes cards drift toward sameness; the brief keeps the category wide.*

*How to read a brief: the subjects are a direction, not a boundary — lines of thought to write
cards in, the feeling and the territory to look into, not a checklist. A subject that isn't
listed still belongs if it fits what the category is about. The order means nothing. It is fine
that many subjects have no card yet. Build new cards outward from what the category is for,
never by copying what its cards already ask.*

*After Dark is grown-up, never juvenile: questions about sex that start a real conversation, not
drunk sex-talk trivia. That holds for every After Dark category, Bare included.*

### Life
**App line:** Everything that has to be done
**About:** Ordinary daily life. The things that have to be done, and how this person does them.
Nothing special, and still unmistakably them.
**Lines of thought:** mornings and bedtimes, sleep · cooking, food, groceries · cleaning, laundry,
chores · money from day to day · errands, admin, paperwork, appointments · getting around ·
the phone, messages, screens · neighbours and the local shop · small daily mishaps · lists,
calendars, keeping track · looking after yourself (doctor, dentist, haircut) · looking after
others' practical needs (pets, plants, the people you cook for) · routines, and the habits other
people notice · getting older, as it shows in daily life.
**Where it stops:** the job is Work's · free time and fun are Unwind's · the place you live is
Home's · how your head works is Mind's and Self's · wishing life were different is Wish's ·
principles are Values' · Warm and Quick touch daily life in one line; a Life card goes one story
deeper.

### Home
**App line:** Your four walls, and everything around them
**About:** The place you live, from the chair you sit in to the town around it, why it's that
one, and where you'd go next.
**Lines of thought:** your corner, your chair, your room · the objects in it · how it's furnished,
decorated, kept or not kept · the view, the sounds, the smell, the light · who you live with ·
guests, having people over, who has a key · your street and neighbourhood · your town or city,
and why you live there · moving house, packing, the first night somewhere new · the homes you've
had as an adult · where you want to live next, the dream place.
**Where it stops:** the house you grew up in and what it did to you is Roots' · the chores done
in the house are Life's · travel is Unwind's · a Home card is about the place, not about
belonging as a feeling.

### World
**App line:** Everything out there, through your eyes
**About:** The world out there: how it works, where it came from, where it's going, and where you
stand in it. Systems over blame — curious and neutral, not bashing.
**Lines of thought:** history · the future · technology and the internet · science and discoveries
· change in your lifetime, and how you took it · politics, power and the systems that land in
your life · fairness and privilege · money and the economy · other countries and cultures, and
your own · nature and climate · the news · big open questions a table can argue about.
**Where it stops:** art and media are Culture's · personal principles are Values' · meaning and
faith are Spirit's · how people tick inside is Mind's and Self's.

### Attract
**App line:** Who you notice first
**About:** Attraction both ways — what pulls you to someone, in looks and in character, and what
it's like to be wanted. Light and fun; the safe side of After Dark's edge: just acceptable without
being After Dark. A card here can be answered honestly without telling anything about sex.
**Lines of thought:** first impressions · your type in looks, and in character · bodies, and what
you notice first · what clothes do, on you and on someone else · being looked at · crushes:
celebrity, inconvenient, hopeless · chemistry with strangers · flirting and being flirted with ·
tension that never went anywhere · the moment you knew you wanted someone · wanting someone you
shouldn't · being wanted, and what it does to you · wanting that wasn't returned · turning
someone down, being turned down · attractions that made no sense · instant turn-offs · who you
become when you're attracted · daydreams · voices, style, the way someone moves, their vibe ·
what others find attractive in you.
**Where it stops:** once the honest answer is about sex, it belongs in After Dark · dating and
relationships are Romance's · questions about the two of you are the Us categories'.

### Flesh ✦
**App line:** Undressed, and honest about it
**About:** Sex in a proper form: somewhat explicit, never shocking, and any subject is allowed.
Honest, warm, sometimes playful. Less detail than Carnal.
**Lines of thought:** how it started — the pickup, the first move, seduction · the first touch,
kissing, making out · undressing and the build-up · the setting: where, the light, music, the
mood · sex away from home: holidays, hotels, somewhere new — and who you are there · spontaneous
versus planned · waking up together · first times with someone · chemistry: why it worked with
one person and not another · casual versus in love · how often, and whether that suits you ·
confidence in bed, your body with someone · talking in bed · fun and play in bed · what makes sex
good for you · experiences that surprised you · what trust makes possible · affection in public ·
afterwards.
**Where it stops:** the same subjects can appear in Carnal, Bare or Kink — the split in After Dark
is how far the answer goes, not the topic. A subject may sit in two categories only if the card
asks for a different story. At most one Flesh card is about touch itself.

### Carnal ✦
**App line:** Sex as you actually have it, up close
**About:** Flesh's explicit sibling. Sex as you actually have it:
what you've experienced, what you like and what you don't, told in detail and with insight into
yourself.
**Lines of thought:** what you love in bed, and what you can't stand · the best sex and the worst ·
what you always come back to, and what you tried once · pace and rhythm · oral · orgasms, yours
and theirs · the body during sex: sweat, mess, sounds · quick versus a long night · morning,
half-asleep, drunk and sober sex · make-up sex, break-up sex, sex after a fight · sex in a long
relationship versus with someone new · the first time with a new person, learning each other ·
asking for something, guiding someone mid-way · what kills it mid-way · the aftermath ·
how your sex has changed over the years · what sex has taught you about yourself · feeling
desired · porn and erotica · losing yourself · sex when you were sad, stressed or grieving · what goes
through your head during it · sex that made you emotional · the moment you realised you'd got
good at it.
**Where it stops:** facts, figures and silly stories are Bare's · specific kinks and how far you go
are Kink's · the lighter version is Flesh's · questions to your partner are Us: Intimate's. If
Flesh covers the same subject, the Carnal card asks for a different story, not the same one with
more detail.

### Bare ✦
**App line:** (unchanged) Direct to a fault — the questions your friends ask three drinks in
**About:** Facts, figures and confessions, told straight. An answer can be a number, or the story
that makes the whole table laugh. Blunt is allowed; grown-up, never juvenile. If a card could
appear in a drunk party game, it doesn't belong here.
**Lines of thought:** your count, how often, ages · firsts and lasts · places · where you meet the
people you sleep with · things that went wrong, small injuries · being only human · faking · solo sex · toys: bought, hidden, found · sexting, nudes sent
and received · apps and hook-ups and how they actually went · myths you believed, sex education ·
age gaps · what your friends know about your sex life · the longest dry spell, and the busiest
stretch · who knows what about you · health: tests, scares, contraception · sex on alcohol or
drugs · sleeping with a friend · the ex you'd go back to for one night · sex dreams about people
you know · how long it's been.
**Where it stops:** what it was like, in detail, is Carnal's · what you're into is Kink's (a
taboo can still be a blunt Bare confession) · the lead-up is Flesh's.

### Kink ✦
**App line:** What does it for you, exactly
**About:** What turns you on in particular and why, and how far you'd take it. Your taste and your
edges — not one specific night (that's Carnal).
**Lines of thought:** what turns you on, and where that comes from · the first spark: how you found
out · fetishes: materials, uniforms, body parts, objects · power: being in charge, surrendering,
control · pain and intensity · restraint and blindfolds · role play and scenarios · words: praise,
dirty talk, being told what to do · watching and being watched · the thrill of maybe getting
caught · more than two, swapping, open arrangements · toys and gear · fantasy versus what you'd
really do · how your edges have shifted · your hard limits · taboo · talking about it: how you
bring it up, agreements, aftercare · kink inside a relationship · clubs, parties, scenes · shame
and pride: who knows, who never will.
**Where it stops:** sex as it happened, in detail, is Carnal's · blunt facts and confessions are
Bare's · the lighter version is Flesh's · questions to your partner are Us: Intimate's.

### Us: Intimate ✦
**App line:** Ask each other what you'd never ask anyone else
**About:** Your physical and sexual life together, asked straight to the person across from you.
Warm, direct, allowed to be playful. Some cards ask you to show it, not tell it.
**Lines of thought:** what works between you, and what you want from each other · how it started,
your first time together · who starts things · how it's changed since the beginning · the best
night you've had together · times and places, on holiday · touching and kissing · when your
wanting doesn't line up, dry spells together · stress, work and kids, and what they do to it ·
jealousy and other people · fantasies about each other · what you admire about each other's
bodies · what you've learned from each other · laughing together in bed, your little rituals ·
what's hard to ask each other.
**Where it stops:** a card that isn't asked to your partner is Flesh's, Carnal's, Kink's or Bare's ·
the non-physical side of your relationship is Us: Love's.

### Culture
**App line:** Everything you love or hate that someone else made
**About:** Your taste, and what it says about you. Everything people make, as taste: buildings,
design, art, music, film, books, games, food, fashion, humour, the internet. What you love, what
leaves you cold, and how your taste formed and changed. Culture is the "what", the tangible thing.
**Lines of thought:** buildings and places that do something to you · design: furniture, objects,
cars, the things you use · sculpture, painting, photography, art in the street · crafts:
handmade things, makers you admire · music, film, series and books · games and sport as a fan ·
food as taste: cuisines, restaurants, what you'd never eat · fashion and style · humour: what
makes you laugh, and who · the internet: creators, memes, rabbit holes · trends you joined, and
trends you refused · concerts, festivals, museums · taste you inherited, and taste you found
yourself · what you'd show someone to explain who you are · things you hated at first and love now
· being moved by something made, as one theme among many · art versus the artist.
**Where it stops:** why free time matters to you is Unwind's · your country and culture are
World's · cooking day to day is Life's · music in your body is Body's · your own house and rooms
are Home's; a building or design as something you admire or hate is Culture's.

### Roots
**App line:** (unchanged) The house you grew up in, and what it's still doing
**About:** Your childhood and where you come from: the people, places and things that made you,
the good and the hard, and what's still with you. Cards must also work for players with few
childhood memories: stories the family tells, things you kept, where the family comes from,
grandparents, words and habits from where you grew up, what people expected of you.
**Lines of thought:** the house and the neighbourhood you grew up in · childhood friends,
brothers, sisters, cousins · school, classmates, the playground · games, toys, outside play ·
holidays and family trips · food at home · rules and punishments, and what you got away with ·
money at home · the music and TV of your childhood · what your parents did for a living ·
traditions, celebrations, birthdays · the village, town or country you come from · moving as a
child · what you were like as a child · your grandparents and their house · the neighbours ·
your first pet · chores you had to do · the language or dialect at home · faith at home ·
the first time away from home · stories your family tells about you · things you kept ·
what's still with you.
**Where it stops:** your family as it is now is Family's · later turning points are Past's ·
where you live now is Home's · the rules you live by now are Values'. Music and TV of your
childhood stay here as childhood; as taste they are Culture's.

### Wish
**App line:** Dreams kept, dreams outgrown
**About:** Wanting: what you want from your life, the dreams you kept and outgrew, the other life
you could have had, plans and the courage they take. Concrete wishes, not reflection on your life.
**Lines of thought:** childhood dreams, and where they went · the plan you keep putting off · the
life you almost lived · what you're saving up for · a wish that came true, and how that felt ·
what you'd learn if time didn't matter · wanting what someone else has · letting a wish go · a
secret ambition · the next five years · what you'd do if you weren't afraid · who you're slowly
becoming · wanting less · a deadline you set yourself · the strangest item on your list · a wish
for the world, not for yourself.
**Where it stops:** daily life is Life's · career ambition is Work's · wanting a person is
Attract's · regret about the past is Past's · meaning is Spirit's.

### Work
**App line:** The job you have, and the ones that got you here
**About:** Working life in full: jobs, colleagues, money and the reality of the day, as well as
ambition and meaning. Study, side jobs and unpaid work count too.
**Lines of thought:** first job, worst job, strangest job · bosses, good and bad · colleagues,
friends at work, the work party · an ordinary working day · mistakes and disasters at work ·
money: first pay, raises, asking for more · fired, quitting, job interviews · work you're proud
of · burnout and balance · ambition, choosing a field · side jobs · what people get wrong about
your job · stopping work, retirement · the job you'd do for free · rituals at work: coffee, Friday
drinks · being out of work · working from home · uniforms and work clothes · dreams about work ·
the job your parents wanted for you · being the boss yourself.
**Where it stops:** fun and hobbies are Unwind's · chores are Life's · a talent you never turned
into a job can stay here.

### Spirit
**App line:** What you believe when no one is asking
**About:** The big questions as you've lived them: belief and doubt, death, meaning, awe, ritual,
luck and fate, and what you hope is true.
**Lines of thought:** what you were raised to believe, and what's left of it · faith, doubt,
changing your mind · death: your own, what you think comes after · close calls · awe, wonder,
feeling small · rituals, prayer, meditation · sacred places · signs, coincidences, luck and fate ·
superstitions · what your own funeral should be like · what you'd ask the universe if you got an
answer · faith talk at the family table · karma · things you can't explain · moments of grace ·
the holy in everyday things · rebirth, the soul.
**Where it stops:** loss and mourning are Grief's · principles are Values' · gratitude to people
is Connect's · how your head works is Mind's.

### Body
**App line:** How you treat the only body you'll get
**About:** Living in a body: what it can and can't do, how it feels, how you treat it, and how
others see it. Health, movement, senses, ageing, appearance. Not sexual.
**Lines of thought:** strength and limits · sport and movement · injuries, scars, the hospital ·
illness and health scares · pain · senses: smell, touch, taste, hearing · getting older, the first
grey hair · appearance: hair, tattoos, piercings, how tall you are · you and the mirror · how you
see your body · what your body tells you: gut feelings, tension · rest and care: massage, sauna ·
hangovers and what you put into it · body and emotion: crying, blushing · your voice · doctors
and medicine · a moment of endurance · cold, heat, hunger · your body after illness, children or
age.
**Where it stops:** sex is After Dark's · the body as attraction is Attract's · food as taste is
Culture's, cooking is Life's.

### Unwind
**App line:** What you do when nothing has to be done
**About:** The why and the feeling of free time: holidays, hobbies, games, fun, rest, and the
things that make life worth it. Culture covers the what.
**Lines of thought:** holidays and travel · weekends, the perfect Sunday · hobbies you kept, and
ones you dropped · making things · fun with friends, nights out · doing nothing · outdoors, the
weather, the seasons, camping · small pleasures · dancing · getting out of your head · a holiday
that went wrong · collections · festivals · a guilty-pleasure pastime · what you do to reset ·
play as an adult.
**Where it stops:** media and taste are Culture's · sport as body is Body's · chores are Life's.

### Connect
**App line:** The way you let people in
**About:** How you connect with people: strangers, neighbours, colleagues, old acquaintances, and
your friends, partner and family too. How you start a conversation, how close you let people
come, how you handle conflict and repair. A Connect card asks about connecting in general, so the
answer can be about anyone; a card about one kind of relationship belongs to that category.
**Lines of thought:** small talk with strangers, and the moment it turns into a real conversation ·
the people you see every day and barely know · starting a conversation, and getting out of one ·
texting versus calling, voice notes, how fast you reply · who really listens to you, and who you
really listen to · asking for help, and offering it · staying in touch over distance · picking up
with someone after years · loneliness, and company that still feels lonely · parties and crowds,
and the corner you end up in · people you only know through a screen · showing someone they
matter · conflict, apologies and forgiving · being the one who reaches out first.
**Where it stops:** a card about friends in particular is Friendship's · about partners, Romance's ·
about relatives, Family's · the people at this table are the Us categories' · how your head works
is Mind's.

### Friendship
**App line:** The people you picked yourself
**About:** Your friends: how you found them, how you keep them, how you lose them, and what
friendship is like day to day. The fun of it as much as the loyalty.
**Lines of thought:** how you met your closest friends · the group: the group chat, the roles in it,
who organises · the things only your friendship has: a running joke, a standing date, a habit
nobody else gets · friends from different parts of your life who have never met · old friends who
knew you before you became you · friends and partners: jealousy, a friend's partner you can't
stand · friendships across ages, with a colleague, with an ex · falling out, and making up ·
making friends as an adult · friendships that faded, or ended · the friend who shows up · honesty
between friends · laughing together.
**Where it stops:** how you connect with people in general is Connect's · romance is Romance's ·
the friends at this table are Us: Friends'.

### Romance
**App line:** From the first date to the last goodbye
**About:** Love as you've lived it: meeting, dating, falling, staying, ending. The stories as much as
the patterns.
**Lines of thought:** how you meet people: apps, friends, chance · first dates, the best and the
disasters · the moment it became official · exes: the one that got away, staying friends, running
into them · moving in together · long distance · weddings, proposals, anniversaries · jealousy ·
love at different ages · what your friends and family thought of your partners · falling in love
· the patterns you repeat · breaking up, and being left · being single · romantic attempts that
failed.
**Where it stops:** crushes and attraction are Attract's · sex is After Dark's · your partner, asked
directly, is Us: Love's · your family as it is now is Family's.

### Family
**App line:** The family you have now
**About:** Your family as it is now, as an adult: parents as people, brothers and sisters, the
partner's family, children or none, the whole wider circle. Roots is the past; Family is the
present. Cards must work for everyone at the table — people without siblings, without children,
without living parents, or with little contact — so ask about the family a player has, not one
they're assumed to have.
**Lines of thought:** brothers and sisters, now that you're adults · in-laws and your partner's
family · family gatherings: birthdays, holidays, the family group chat · cousins, nieces, nephews,
the wider family · family news: who tells whom, and who hears last · looking after each other:
care, money, help · family abroad, and family you rarely see · the stories that get told at every
gathering · parents as people, now that you're grown · the roles everyone plays · what the family
argues about · chosen family · children: wanting them, having them, not having them.
**Where it stops:** growing up and childhood are Roots' · a romantic partner is Romance's · family at
the table is the Us categories'.

### Self
**App line:** The person under all the parts you play
**About:** Who you are as a person: your character, temper, pride and stubbornness, how you see
yourself against how others see you, and the moments you felt most yourself, or not at all.
**Lines of thought:** contradictions in your character · compliments and how you take them ·
courage that became routine · the part of you that should never change · a moment you were proud
of yourself and told no one · a time you acted completely unlike yourself · the nickname that
stuck · what people get wrong on first meeting you · what you're quietly vain about · what you're
stubborn about · the age you feel inside · who you are alone, when no one sees · small victories
over yourself · loneliness as a feeling · being disliked, and letting it go · your reputation in the places you go · introducing yourself without your job ·
surprising someone who thought they knew you.
**Where it stops:** how your head works is Mind's · turning points and how you became this person
are Past's · what you hide and what it costs others is Shadow's (Self holds the whole person, the
good parts too) · right and wrong is Values' · how you are with other people is Connect's
(loneliness as a feeling is Self's; company that still feels lonely stays Connect's) · looks are Body's and Attract's.
**Guardrail:** no card assumes a job, a partner or a big circle.

### Mind
**App line:** How your head actually works
**About:** How your head works: thinking, remembering, noticing, deciding, learning, worrying,
daydreaming, getting stuck, and the odd things your brain does that you've never told anyone.
**Lines of thought:** habits that stick or don't · thought loops · rewritten and earliest memories ·
silence and boredom · your inner voice · learning and unlearning · who you are at 3 a.m. · dreams
at night, and the one that comes back · where your best ideas turn up · the tricks you use to fall
asleep · deciding fast or slowly · rabbit holes and short obsessions · what you notice that nobody
else does · losing all sense of time in something · useless things you remember perfectly · the
song stuck in your head · changing your mind, and what it takes · gut feeling against thinking it
through · willpower: giving in, swearing off, starting again.
**Where it stops:** who you are as a person is Self's · what you do to relax is Unwind's · feelings
right now are Raw's · superstition and the unexplained are Spirit's · learning on the job is Work's
· deciding what's right or wrong is Values' · putting things off (admin, chores, unread messages)
is Life's.
**Guardrail:** curiosity, not diagnosis: no mental illness, therapy or medication.

### Values
**App line:** Your principles, tested
**About:** What you hold to be right and wrong, where you got it, and how it holds up in everyday
situations, not only in big dramas. Includes open position cards, the debating kind.
**Lines of thought:** what you'd refuse whatever it cost · a line someone crossed · the family
sentence you live by or against · rules you break on purpose · power you never agreed to give ·
speaking up or staying silent · white lies and when they're fine · the found wallet and the wrong
change: what you do when no one checks · loyalty against the truth · what you'd do for money, and
what you wouldn't · fairness, and something that felt deeply unfair · someone you admire for how
they live · a moral question you changed your mind on · what you'd protest or stand up for ·
generosity and giving things away · judging others, and being wrong to · open dilemmas (is it ever
right to lie to a child) · promises and keeping your word.
**Where it stops:** where you fail others (vices, cruelty, lies) is Shadow's · belief and meaning
are Spirit's · what home taught you in general is Roots' (Values takes it only as a principle) ·
money as a story from your past is Past's · separating art from the artist is Culture's.
**Guardrail:** no party politics or hot-button issues that turn the table into a fight; debate
cards are open dilemmas, not tribal ones.


### Past
**App line:** The chapters that made you
**About:** Your story as an adult: the decisions, turning points, phases, risks and lucky breaks,
what you survived, and the years that changed the plot.
**Lines of thought:** the decision you almost didn't make · the phase you're in now · what you
survived · staying too long · a failure · the best trouble · scars · the year that vanished · the
first place you lived on your own · something you quit · moving to a new city or country · a lucky
break · your best year · a chance meeting that changed the direction · a risk that paid off, or
didn't · a bridge you burned · starting over · advice you ignored · the night everything changed ·
an old photo you barely recognise yourself in.
**Where it stops:** growing up is Roots' · exes and old relationships are Romance's · jobs and
career are Work's · people you lost are Grief's · what it still does to you, and what's unsaid, is
Deep's · the future is Wish's.
**Guardrail:** works for players in their twenties and for people with few childhood memories.

### Attempts
**App line:** You tried. Tell us how it went.
**About:** Anything you went for, and how it went: the flops, the wins, the near misses and the
comebacks, asked once it's over and fun to tell. Band 3, Beneath the Surface. Every card has an
attempt in it.
**Lines of thought:** a first try at something · learning something as an adult · going for
something without being ready: an audition, a tryout, an application · a public flop: a speech,
karaoke, a toast · a kitchen disaster in front of guests · fixing something yourself · a dare or a
bet · a competition or race you entered · a plan that fell apart, and one that worked against the
odds · trying to impress someone · a surprise you planned · a resolution · a business idea or side
hustle · beginner's luck · trying again after failing · what you kept trying at the longest ·
something you're glad you gave up on · getting through something hard, told from where it ended
well.
**Where it stops:** turning points and failures that still sting are Past's · small fond moments
with no attempt are Warm's · holidays gone wrong are Unwind's · career moves and achievements at
work are Work's · winning in a way you're not proud of is Shadow's · dating and its disasters are
Romance's.

### Deep
**App line:** What you need, and who you let see it
**About:** The questions that need trust: what you need from people, being seen and known, regret,
forgiveness, love as you give and need it, what you've never said, what you want to leave behind.
**Lines of thought:** what you'd say if someone asked the right question · crying · what you need
to hear · rerunning a conversation · being forgiven · making peace · what should be said about you ·
a message you wrote and never sent · kindness you got when you didn't deserve it · what you're
still proving, and to whom · asking for help, and what it cost · the first time you felt completely
safe with someone · when you stopped needing someone's approval · what love looks like in practice
for you (any kind of love) · being braver than you felt · what you've only ever told one person.
**Where it stops:** what happened is Past's (Deep is what it still does to you) · feelings tonight
are Raw's · harm you do to others is Shadow's · loss is Grief's · your character in general is
Self's · day-to-day connecting is Connect's · falling in love and dating are Romance's.

### Raw
**App line:** Tonight, unfiltered
**About:** Right now: this evening, this week, this room. What you feel, want and think at the
moment, said before you soften it. Present tense only. Not a fun category: the point is that it
costs something to say. A card may land on something good (a want, an excitement) only when saying
it still exposes you.
**Lines of thought:** what you censored tonight · what you want right now · jealousy · anger under
another name · pretending to be fine · performing · pettiness · what you got away with this week ·
being unfair lately · fear of this game · what's been on your mind since you woke up · who you're
avoiding right now · what you'd rather be doing than this · what's keeping you awake lately · what
you nearly said no to tonight · what you're secretly hoping for this week · what tired you out today.
**Where it stops:** anything not happening now belongs to its own category · the people at this
table are the Us categories' · your worst side over time is Shadow's.
**Guardrail:** no card makes one player judge another player out loud.

### Shadow
**App line:** The side of you that does the damage
**About:** Your worst side and what it does to others: lies, cruelty, vices, envy, getting your
way, the harm you did (often without meaning to), and whether you put it right. Honest, not
self-flagellating; cards may ask why, systems over blame.
**Lines of thought:** lying · the cruellest thing you said · you at your worst · what your
presentation lets you do · faked emotion · hurting without meaning to · a vice · anger · comfort
over integrity · what you despise in others and recognise in yourself · an apology you owe · a
grudge you keep on purpose · enjoying someone else's failure · revenge, small or big · getting your
way by working on people · taking credit · ghosting · a rumour you spread or let stand · being the
bully, or the one who watched · the excuse you use most · winning ugly.
**Where it stops:** what you hold to be right is Values' · feelings tonight are Raw's · what you
need and being seen are Deep's · what turns you on is After Dark's, never Shadow's.

### Grief
**App line:** Loss, and the shape it left
**About:** Anything that can be mourned: people, relationships, friendships, places, health, a
future you'd counted on, a version of yourself. How it hit, what you did with it, what stayed.
It does not go soft.
**Lines of thought:** a loss you're not finished with · grieving in advance · talking to the dead ·
how you grieved · who showed up · objects · habits you kept from them · what you haven't mourned yet ·
losses that weren't a person · who you had to become · a relationship you mourned · a friendship
that ended without a fight · a pet · a house or place that's gone · a funeral that made you laugh ·
what they left you (a recipe, a saying, a voicemail) · the day you still mark · grieving someone you
didn't get on with · being far away when it happened · the goodbye you got, or didn't · losing
someone while they were still alive · a future that won't happen · helping someone else grieve ·
what people said that helped, and what didn't.
**Where it stops:** death and what comes after, and close calls, are Spirit's · turning points are
Past's · regret towards people still alive is Deep's · ex stories are Romance's (the ending as a
loss is Grief's).
**Guardrail:** someone at the table may be grieving right now; cards invite, never force. Not soft.


### Quick
**App line:** Small true things, answered before you can think
**About:** Tiny facts about you that come out in one breath: objects, habits, senses, small
preferences, what's in your bag and your drawers. No thinking needed, and still unmistakably you.
Band 1: every card is light.
**Lines of thought:** the last thing you made · a song stuck in your head · your splurge · the
disgrace drawer · what you're always late for · smells · what's in your bag · your nickname ·
textures · a childish delight · your season · what you fix in other people's houses · the last photo
on your phone · what you'd order without looking at the menu · your karaoke song · what you always
forget to buy · the snack you hide · the word you overuse · how you take your coffee or tea · the
first thing you notice in a room · something you collect without meaning to · your side of the bed.
**Where it stops:** anything that needs a story is Warm's · taste in things other people made is
Culture's · daily routines are Life's · fun and free time are Unwind's.

### Warm
**App line:** The fond, the funny and the faintly ridiculous
**About:** Light stories with warmth in them: fondness, small pleasures and quirks, the odd things
you love or can't stop doing, the people and moments you remember with a smile. A short story, not
a fact. Band 1: every card is light.
**Lines of thought:** a chore you don't mind · what ruins your morning · cooking you miss · clothes
with a story · suspiciously specific knowledge · a stranger you remember fondly · "I wish I could do
that" · repaired, not replaced · blowing things out of proportion · going gloriously too far · the
sentence everyone's tired of hearing · the best trouble you got into · a tradition you made up
yourself · something you've kept long past its use · an animal that chose you · a word you said
wrong for years · the best present you ever gave · a lost-and-found story · the café, shop or bar
where they know you · a small win this week · a ridiculous fear.
**Where it stops:** a fact without a story is Quick's · free time and fun are Unwind's · things other
people made are Culture's · the people in your life are Connect's and Friendship's · anything that
stings belongs further into the deck.


### Between Us
**App line:** About each other, directly
**About:** Questions to the person across from you, whoever they are: a friend, a partner, a
colleague, someone you're getting to know. What you see in each other, what you've noticed, what
you've never said. No card assumes a friendship or a love. Band 4.
**Lines of thought:** first impressions · the question you've never asked · common ground · what
the other needs to hear · impact you never mentioned · knowing more than you let on · a quote that
stuck · habits you adapted to · a kind warning · what should never change · the most "you" thing ·
a trait you'd borrow from each other · where you'd take each other for a day · the moment tonight
you liked them most · what you'd ask them advice on · what you guess about each other's past · the
song you'd pick for each other · a compliment you've never given · what the other is like when
nobody's watching · when you first trusted them.
**Where it stops:** this friendship is Us: Friends' · this love is Us: Love's · working together is
Us: Colleagues' · the physical side is Us: Intimate's.

### Us: Friends
**App line:** About this friendship, directly
**About:** Your friendship, asked straight to your friend: how it started, what it's made of, what it
has survived, what you'd change. Band 4.
**Lines of thought:** the moment it became real · what you wish you did together · what's still not
understood · an unspoken need · how it changed you · your favourite story · trust · pride in each
other · what has shifted · who you'd introduce each other to · your running joke · a fight you got
through · when you needed each other most · when one let the other down · what happens if one of you
moves away · how you'd describe each other to a stranger · what you've borrowed from each other · a
secret that stayed between you.
**Where it stops:** friendship in general is Friendship's · what any two people see in each other is
Between Us'.

### Us: Love
**App line:** About this relationship, directly
**About:** Your relationship, asked straight to your partner: what you give each other, what you
miss, what you avoid, what you've decided, and how love shows between you. Band 5 (one deeper than
the other Us categories, so its deepest cards stay within one step of the band).
**Lines of thought:** what you'd miss most · what you've stopped asking for · what you're avoiding ·
falling again · how you know you're loved · what was decided before · a version you miss · what
you'd change · what's still a mystery · the fight you should have · feeling yourself · deciding they
were worth it · how you each tell the story of how you met · your little rituals · money between you ·
how you make up · each other's families · what you want more of this year · the hardest time you got
through · what you've learned from each other · time apart.
**Where it stops:** the physical side is Us: Intimate's · love in general is Romance's.
**Guardrail (all Us):** every card is asked to the person across from you; none assumes children,
living together or marriage.


### Us: Colleagues
**App line:** About working together, directly
**About:** Your working relationship, asked straight to the colleague across from you, at the level
of The And's Coworkers edition: what you've noticed about each other at work, how you work together,
what you'd learn from each other, the person behind the role, and "we" cards about the two of you as
a pair. Band 4. New category, added 2026-11-01.
**Lines of thought:** first impressions at work, and what you got wrong · what you'd steal from how
the other works · a day you'll never forget together · what the other is secretly great at · what
drives the other · what the other is afraid of at work · something the other handled that you
couldn't have · what the other holds back · a habit of theirs that makes you smile · what you'd say
if you weren't colleagues · when you knew you could trust them · what they need from the team · the
version of them outside work · how you split the work · the disagreement that made you better ·
what you never talk about · what you still have to figure out together.
**Where it stops:** work in general is Work's · a colleague who's become a close friend is Us:
Friends' · what any two people see in each other is Between Us'.
**Guardrail:** only about the two of you; no gossip about colleagues who aren't there; no pay or
reviews. A manager may play too.

## NOTE — decks living in the app, not in this file
Colbert Questionnaire · Priya Parker's questions · the 36 Questions to Fall in Love · Magical Questions (School of Life). These are separate sets held in the app.

---

# HOUSE STYLE — how a card is built

*What the strongest cards in this deck already do. Written down so the next pass is deliberate rather than instinctive.*

## The voice

The subject matter is not what makes a card recognisable — every deck asks about sex, family and regret. What this one does, at its best, is **reveal a pattern or expose a contradiction**: the gap between who someone thinks they are and what they actually do. *"You tell yourself you have a type. Who do you actually keep ending up with?"* and *"Which pattern do you keep bringing into relationships, invited or not?"* could not come from another deck. That's the register to write toward when a slot opens.

## Rules

1. **Anchor story cards on the pivot, not the topic.** A memorable story turns on one moment — the realisation, the surprise, the thing that changed. A card that names the topic gets an anecdote; a card that names the pivot gets the anecdote *and* the reason it stuck.
2. **One question per card.** A second question doesn't deepen the first, it replaces it — players answer the louder one and the first goes unanswered. **Two sides of one question is still one question**: a card may light the same subject from both ends — hide and show, difficult and beautiful, hold back and let through — because the player answers one thing, their relationship with it, from two angles. What rule 2 rules out is a second, different question that competes with the first. Don't flag or split a card just for having two halves; check whether the halves are one subject (fine) or two subjects (not).
3. **A second clause earns its place only if it changes the answer.** *"— and did you let it go?"* changes it. *"— and how does that feel?"* does not.
4. **Don't hand the player the category.** Listing the kind of answer you expect narrows the answer to your list. Name the moment and let them bring the category.
5. **Every card must be answerable by someone who has no story.** A card that only works if you've lived the specific thing is a dead card for half the table.
6. **Twelve per category, always.** There is no adding a card, only swapping one. A new card names the card it displaces. The displaced card is removed; it goes to the BENCH only when it is worth keeping for a later slot and the user asks for that.
7. **Spaced em dash — like this.** House punctuation throughout.
8. **Concrete over abstract, always — with one exception.** A card names one specific
   real thing — a moment, a body part, a text message, a mishap, an object, a fantasy —
   and asks the player to produce their own instance of it. It never asks the player to
   characterize or theorize a feeling in the abstract. *"Tell about the moment sex went
   most embarrassingly wrong"* is concrete; *"What does sexual fulfilment feel like"* is
   not — the second invites a definition, not a story. The exception: a meaning or
   theory question is fine, even good, when it produces real insight into who someone
   is — preferably still reached through a story or example rather than pure abstraction
   (Attract 8's celebrity-crush card gets at type and taste through named examples).
   Purely theoretical cards are also fair game when they're just genuinely fun to argue
   — World 10, *"Is progress real?"*, is the model: nothing concrete in it at all, and it
   works anyway. The rule against abstraction is really a rule against vague
   *feeling-talk* standing in for a real answer, not a ban on ideas.
9. **Confession over analysis.** The strongest move invites disclosure of a real thing
   that happened or is true, not reflection on a pattern. *"Tell about X"* beats *"What
   does X mean to you."*
10. **Never fixate on one narrow subject while hunting for a card.** If an angle isn't
    landing after one or two tries, the fix is a genuinely different angle on the
    category — not a prettier rephrasing of the same one. Rewording "the pull" as "the
    edge" as "your body's instinct" is the same failed attempt three times, not three
    attempts.
11. **A category is as broad as it can be before it collides with its neighbor — and
    should be pushed that broad, or it goes stale fast.** Flesh isn't "about touch," it's
    sex-light in full: prelude, teasing, undressing, kissing, mishaps,
    body-consciousness, fantasies — anything sexual lighter than Carnal/Bare's explicit
    register. Unwind isn't just relaxation, it's holidays, free time, hobbies, fun. Name
    the category's actual outer edge before writing toward it, not the first association
    the category name brings to mind.
12. **"Me", "I" and "us".** A "me" is allowed,
    but new cards are written without a "me": the card is pulled from the player, *"Tell about
    the moment..."*. Cards that already have one keep it. An "I" works in an open "…" card the
    player finishes in their own voice: *"The closest thing I have to a ritual is..."*. "Us"
    ("take us there") speaks to the table and stays. The Us categories ask the person across
    from you, so their "me" is always right.
13. **Vary how a card asks.** About four in five cards start with a question word; the aim is six
    in twelve per category, eight at most, so the deck doesn't read as a questionnaire. Mix in an open "…" sentence, a
    statement with a short ask, a scene, "Quote…", "Name…" or "Point to…". A card invites, it
    doesn't order: "Tell about…" became the stock way out of "What", and most such cards read better
    with the words taken out. Every proposal
    slot offers at least one alternative that isn't a question, and a category never loses its
    non-question cards to a rework.
    The open sentence comes first among these: a card can simply start with
    "The…" or "A…" and trail off — *"The time you went gloriously too far…"* works without any
    command. Mix those and the other devices so no one shape takes over.
14. **Write for the band.** Every category has a depth band (1–7, in `categories.js`). A new card
    sits within one step of it. Read the category's About and its band before writing, and check
    each alternative against it before proposing.

## Lenses

Useful for auditing a category rather than generating cards. In rough order of how much they're worth to this deck:

**Contradiction · Pattern · Projection** — the signature. *Projection* ("what do you think the person across from you thinks?") is the most underused of the three: people reveal themselves while pretending to describe someone else.

**Permission · Trade-off · Meta · Future** — underused and productive. *Permission* asks what someone finally let themselves have; *meta* asks about the question itself ("what does nobody ever ask about love?").

**Memory · Story · Preference · Embodiment** — already saturated. A new card in one of these registers has to beat an existing card, not merely fill a hole.

## How this works in practice

Four real answers to four cards in this deck. The test a card design lives or dies by: point it at ten different people and each one should be able to land somewhere this specific — the card supplies the aperture, the answer supplies everything else.

**Attract, 8** — *Who is your celebrity crush — and does that line up with your actual type?*
> Nicole Mejia, Florence Pugh, Matilda Lutz, Alicia Vikander, Jessica Biel — the common thread is strength, in presence as much as physique. My type ranges from athletic and curvy to simply toned; what matters is real muscle, definition you can actually see. Softness in the right places is a bonus, not a requirement. What doesn't work for me is thinness without any strength behind it.

**World, 10** — *Is progress real?*
> No — we live in circles that collapse in on themselves again and again. Every ancient civilization shows the same arc; ours has just stretched it out a little further.

**Home, 8** — *The view from your kitchen window — what could you look at every day and never tire of?*
> I want a view of a buzzing city — life rushing by, watched from a safe distance. At least the third floor, so everything is close enough to take in but far enough not to feel like it's in my face. I like liveliness. That said, rolling hills win out sometimes too.

**Flesh, 12** — *How much do you enjoy making someone wait before you touch them?*
> Not much — I like the feel of skin too much, so I tend to find a way to get my hands under clothing as soon as I possibly can.

---

# APP COPY STYLE — preset & chapter subtitles

*Not deck content — these are the short taglines under each preset button and chapter
name in the app (config.js's PRESETS, the chapter descriptions in between-us.html).
Different craft than a card: a card asks a question, a subtitle has to make someone
want to press the button. Written down after several rounds of missing in both
directions before landing on what actually works.*

The two that work without dispute: **"Everything on the table"** (the Everything
preset) and **"Just the two of you"** (Partner). Neither describes what's in the
preset's on-list. Neither names a mechanic. Both are four or five words, and both take
a phrase already sitting in the language and bend it slightly: "everything on the
table" is a common idiom (all cards revealed, nothing held back) doing double duty as
a description of the game itself; "just the two of you" is plain but exact — no
adjective doing any work, just names who's playing.

Two failure modes, both tried and rejected before this was clear:

1. **Describing the mechanic.** "Mostly everything," "romance-shaped, still finding
   out," "you choose how deep it goes" — accurate, but it's reading the on-list back
   to the player instead of inviting them in.
2. **Reaching for a cute, concrete image to compensate.** "Grandma in the room,"
   "finding out if there's a second one," "the friends who don't flinch" — trying to
   be relatable/vivid instead lands as gimmicky, a different register than the rest of
   the app entirely.

The actual target sits between those two: a short phrase, familiar words, bent
slightly sideways — an idiom half-borrowed rather than invented from scratch, with a
little unresolved space left in it, not fully answering "what will happen." There's a
third, quieter failure mode in the same family as the cute/gimmicky one: reaching for
a *worn* phrase instead of a fresh one. "Close enough to go there" felt right on paper
(a genuine double meaning) but "go there" is a cliché doing the reaching-for-relatable
work "grandma" did, just less obviously — it didn't survive being read back in
context. Replaced with "When it doesn't need softening," which borrows a word `raw`
already uses about itself (see its own tooltip) instead of reaching outside the deck's
own vocabulary for an image.

Landed examples: **"Getting to know another side"** (twists "getting to know
someone"), **"Humble beginnings with potential"** (twists "humble beginnings"),
**"Just enough edge"** (echoes "just the two of you"'s shape — starts with "Just,"
names Balanced's real character instead of describing its on-list), **"Professional,
mostly"** (a small paradox — implies the exceptions by naming the rule), **"When it
doesn't need softening"** (borrows the deck's own word for `raw` rather than an
outside image), **"The people who knew you first"** (plain, no twist needed —
sometimes exact and unadorned is the right call, same as "just the two of you").

---

# Change log

Entry format: each card's entry names its slot and question number (for example **Friendship 7, question 214**) and says whether it was a rewording (same question number; the card keeps its place in saved evenings and Favourites) or a replacement (new question number; the old number and its last wording go to `RETIRED_CARDS` in `questions.js`, and are never reused). Entries below this line from before question numbers name the slot only.

## Patch v7.55 — the outside card review, last picks (#184)

- **Romance 4, question 208** (rewording)
  - Old: "Tell about your best first date, and the moment you knew it was going well."
  - New: "Your best first date, and the moment you knew it was going well..."
  - Why: "Tell about" taken out; same card.
- **Past 3, question 243** (rewording)
  - Old: "Tell about a time you surprised yourself with what you could survive."
  - New: "A time you surprised yourself with what you could survive..."
  - Why: "Tell about" taken out; same card.
- **Deep 7, question 271** (rewording)
  - Old: "Tell about a kindness you got when you didn't think you deserved it."
  - New: "A kindness you got when you didn't think you deserved it..."
  - Why: "Tell about" taken out; same card.
- Bench: one added (Attempts).

## Patch v7.54 — the outside card review, Quick 10, Quick 11 and Romance 1 (#184)

- **Quick 10, question 559** (replacement)
  - Old: "What's the most childish thing that still delights you?"
  - New: "What's the best thing you've eaten this month?"
  - Why: Sat close to the new Unwind 1 (playing like a child).
- **Quick 11, question 560** (replacement)
  - Old: "Which season fits you best?"
  - New: "Name a film you could watch again tonight."
  - Why: One of four answers, easy to guess, and one question-word start too many in Quick; from the outside card review. Written for Quick 10.
- **Romance 1, question 561** (replacement)
  - Old: "How do you behave in the first weeks of falling for someone — what's the telltale sign?"
  - New: "Your latest love: who said "I love you" first, and how did it go?"
  - Why: Doubled Attract 10 (who you turn into when you like someone), which stays; from the outside card review, shortened from the user's own idea.

## Patch v7.53 — the outside card review, third picks (#184)

Romance 9 and Bare 3 kept as they are.

- **Attract 7, question 554** (replacement)
  - Old: "Who's occupying your daydreams — and has anyone inconvenient ever taken that spot?"
  - New: "Who did you have a hopeless crush on, and how long did you keep it up?"
  - Why: Asked two things, and naming who you think about now is risky at a table; from the outside card review.
- **Raw 9, question 555** (replacement)
  - Old: "What did you get away with this week?"
  - New: "What do you want right now that you'd be embarrassed to ask for?"
  - Why: Three steps lighter than Raw; from the outside card review.
- **Connect 4, question 556** (replacement)
  - Old: "Do you wait to make the first move, even when you're the one missing them?"
  - New: "The way you get out of a conversation you've had enough of..."
  - Why: Yes-or-no, read as romance, and close to the new Friendship 9; from the outside card review.
- **Us: Friends 12, question 557** (replacement)
  - Old: "Who would you introduce me to — and why?"
  - New: "To a stranger who's about to meet me, you'd describe me as..."
  - Why: Two steps lighter than Us: Friends and about a third person; from the outside card review.
- **Attract 2, question 194** (rewording)
  - Old: "Tell about a moment of chemistry with a stranger that went absolutely nowhere."
  - New: "A moment of chemistry with a stranger that went absolutely nowhere..."
  - Why: "Tell about" taken out; same card.
- **Attract 3, question 195** (rewording)
  - Old: "Tell about turning someone down — and admit whether you liked being asked."
  - New: "The time you turned someone down, and whether you liked being asked..."
  - Why: Two orders taken out; same card.
- **Attract 9, question 558** (replacement)
  - Old: "Tell about a voice that made you lose track of what was actually being said."
  - New: "Which accent or way of talking are you helpless against?"
  - Why: A twin of Attract 5 (the look that stopped you); from the outside card review.

## Patch v7.52 — the outside card review, second picks (#184)

Raw 6 and Roots 2 back to their category's depth; Wish 8, Past 1 and Unwind 1 picked.

- **Raw 6, question 550** (replacement)
  - Old: "This week, more than anything, you're hoping..."
  - New: "What are you ashamed of from this past month?"
  - Why: About three steps lighter than Raw. The old card moves to Wish 8.
- **Wish 8, question 540** (moved from Raw 6; question 507 retired)
  - Old: "The thing you'd learn if time were no object at all..."
  - New: "This week, more than anything, you're hoping..."
  - Why: The outside review's alternatives for Wish 8 were too close to existing cards; the hoping card fits Wish better than Raw.
- **Roots 2, question 551** (replacement)
  - Old: "What can people still hear in you of where you come from?"
  - New: "What did you learn not to ask for at home, and do you ask for it now?"
  - Why: Lighter than Roots at band 6. Old card benched for Past or Warm.
- **Past 1, question 552** (replacement)
  - Old: "What chapter of your life are you in right now, and what would you call it?"
  - New: "The chapter of your life that just ended, and what you'd call it..."
  - Why: The chapter just closed fits Past better than the one you're in.
- **Unwind 1, question 553** (replacement)
  - Old: "The holiday that went wrong and became the one you still talk about..."
  - New: "The last time you played like a child, and who started it..."
  - Why: One of the Unwind cards about trips; an alternative written for Unwind 8. Quick 10 now sits close and gets a new card.
- Bench: one added (Past or Warm).

## Patch v7.51 — the outside card review, first picks (#184)

An outside review found doubles and cards far from their category's depth. The user's picks from its alternatives; Wish 8, Romance 1 and Unwind 1 wait for their own picks.

- **Body 2, question 523** (replacement)
  - Old: "When were you running on empty, and still didn't stop?"
  - New: "What gives you away when you're nervous, however calm you try to look?"
  - Why: Doubled Body 11 (the signal you ignored); from the outside card review.
- **Carnal 2, question 524** (replacement)
  - Old: "Take us through the best sex you've ever had — what made it that good?"
  - New: "The night you knew you'd got good at this, and what told you..."
  - Why: Doubled Carnal 6 (the moment that replays); from the outside card review.
- **Us: Love 3, question 525** (replacement)
  - Old: "What are we both avoiding right now?"
  - New: "The hardest stretch we got through, and what you saw in me then..."
  - Why: Doubled Us: Love 10 (the fight we should have); from the outside card review.
- **Roots 2, question 526** (replacement)
  - Old: "The role you were given among the kids you grew up with, and whether you ever got out of it..."
  - New: "What can people still hear in you of where you come from?"
  - Why: One of three Roots cards about the part you had to play as a child; from the outside card review.
- **Roots 8, question 236** (rewording)
  - Old: "At home, to be safe, you had to be..."
  - New: "At home, to keep the peace, you had to be..."
  - Why: One of three Roots cards about the part you had to play as a child; same frame, about keeping the peace.
- **Family 3, question 527** (replacement)
  - Old: "What surprised you most the first time you spent real time with someone else's family?"
  - New: "In every family someone does the looking after. Who is it in yours?"
  - Why: Doubled Roots 11 (seeing your family from outside); from the outside card review.
- **Past 1, question 528** (replacement)
  - Old: "What's the decision you almost didn't make that changed everything?"
  - New: "What chapter of your life are you in right now, and what would you call it?"
  - Why: One of three Past cards about the same turning point; from the outside card review. If it doesn't work, the fallback is a card about the chapter you just closed.
- **Mind 2, question 529** (replacement)
  - Old: "You give something up, stick to it for weeks, then binge on it. Tell about your cycle."
  - New: "The thing you keep swearing off and keep going back to..."
  - Why: Doubled Shadow 7 (the thing you can't quit); from the outside card review.
- **Shadow 7, question 530** (replacement)
  - Old: "Which vice has survived every attempt to quit it?"
  - New: "The last time asking straight did not work, how did you get your way?"
  - Why: Three steps lighter than Shadow and a double of Mind 2. The user's own wording of an outside alternative.
- **Deep 4, question 531** (replacement)
  - Old: "Name the person who changed your life just by believing in you."
  - New: "Whose approval did you stop needing, and when did you notice?"
  - Why: Three steps lighter than Deep and close to Past 6; from the outside card review.
- **Shadow 10, question 532** (replacement)
  - Old: "When did you last choose comfort over integrity?"
  - New: "Your most-used excuse, and the truth it stands in for..."
  - Why: Doubled Values 7 (the time you kept quiet); from the outside card review.
- **Unwind 8, question 533** (replacement)
  - Old: "The most unexpected beauty a trip ever handed you..."
  - New: "Which yearly event do you plan the rest of your calendar around?"
  - Why: One of two Unwind cards about what a trip gave you; from the outside card review.
- **Us: Colleagues 11, question 534** (replacement)
  - Old: "What do we still have to figure out about working together?"
  - New: "Guess what I'm like on a Saturday morning, then let me correct you."
  - Why: Doubled Us: Colleagues 8 (what we don't talk about); from the outside card review.
- **Us: Colleagues 10, question 535** (replacement)
  - Old: "Tell about the time we were a great team."
  - New: "What would you never hand over to me, and what would you hand over without checking?"
  - Why: Doubled Us: Colleagues 1 (the day we'll never forget); the alternative written for Us: Colleagues 11.
- **Attempts 6, question 536** (replacement)
  - Old: "What worked out when everyone, you included, expected it to fail?"
  - New: "The dare or bet you went through with, and what it cost you..."
  - Why: Doubled Attempts 9 (proving the doubters wrong); from the outside card review.
- **Life 5, question 537** (replacement)
  - Old: "What takes up far more of your life than anyone would guess?"
  - New: "The person next door, and what you know about each other..."
  - Why: Doubled Life 1 (what people don't know about your life); Life 1 kept, an alternative written for it used here.
- **Home 7, question 538** (replacement)
  - Old: "Where is the best light in your home, and when does it fall there?"
  - New: "Why this town, of all places, and what would make you leave it?"
  - Why: One of three Home cards about a spot in the house; Home 4 and Home 8 kept, an alternative written for Home 8 used here.
- **Roots 10, question 539** (replacement)
  - Old: "What from your childhood can't you throw away, and why not?"
  - New: "Where did you go as a child when you wanted to be alone?"
  - Why: Doubled Home 3 (the thing you've kept all your life); from the outside card review.
- **Raw 6, question 540** (replacement)
  - Old: "What are you performing right now — and for whom?"
  - New: "This week, more than anything, you're hoping..."
  - Why: Doubled Raw 12 (what you're hiding from this table); from the outside card review.
- **Grief 6, question 541** (replacement)
  - Old: "Tell about something a loss finally pushed you to do."
  - New: "The first time you helped someone else through a loss, and what you got wrong..."
  - Why: Doubled Grief 12 (who you had to become); from the outside card review.
- **Bare 3, question 542** (replacement)
  - Old: "Tell about a time in bed when you just couldn't, and how the other person took it."
  - New: "Your longest dry spell: how long, and how did it end?"
  - Why: One of two Bare cards about sex going wrong; from the outside card review.
- **Bare 7, question 379** (rewording)
  - Old: "Tell about the moment sex went most embarrassingly wrong."
  - New: "The moment sex went most embarrassingly wrong..."
  - Why: "Tell about" taken out; same card.
- **Carnal 12, question 543** (replacement)
  - Old: "Tell about the first time with someone new after a long relationship."
  - New: "When did you first feel properly desired, and what did it change?"
  - Why: Doubled Flesh 12 (the first time with someone); from the outside card review.
- **Friendship 9, question 544** (replacement)
  - Old: "How did the friends you see together end up as a group?"
  - New: "Who does the arranging in your friendships, and what happens when they stop?"
  - Why: Doubled Friendship 6 (how did it start); from the outside card review.
- **Between Us 7, question 545** (replacement)
  - Old: "Quote something I once said that stuck with you."
  - New: "What would you come to me for advice on, and what never?"
  - Why: Doubled Between Us 5 (what stayed with me); from the outside card review.
- **Between Us 8, question 546** (replacement)
  - Old: "Which of my habits have you quietly adapted to?"
  - New: "A day out you'd plan for the two of us, and what you'd want me to notice..."
  - Why: Doubled Between Us 9 (the habit and the warning); from the outside card review.
- **Mind 8, question 547** (replacement)
  - Old: "What useless thing do you remember perfectly?"
  - New: "What do you notice in a room that nobody else seems to?"
  - Why: Doubled Warm 5 (the odd things you know); from the outside card review.
- **Life 10, question 548** (replacement)
  - Old: "What's the strangest thing you've seen on public transport — or from behind the wheel?"
  - New: "Who cuts your hair, and how much do they know about your life?"
  - Why: Too many "What" starts in Life; from the outside card review.
- **World 9, question 549** (replacement)
  - Old: "Who's the richest person you've ever actually met — and what surprised you?"
  - New: "Which system have you learned to play to your advantage, and what's the trick?"
  - Why: Too many question-word starts in World; from the outside card review.
- Bench: eight added (Body, Family, Past, Shadow, Attract, Life, Home, Friendship).


## Patch v7.50 — Roots 2 (#184)

- **Roots 2, question 230** (rewording)
  - Old: "Who did you grow up alongside — and what did they teach you about yourself?"
  - New: "The role you were given among the kids you grew up with, and whether you ever got out of it..."
  - Why: too light for Roots at band 6; same people, heavier. The first choice was a near-twin of Roots 7, so this one. Picked from three.

## Patch v7.49 — Past to band 5, Grief to band 6, Roots 3 (#184)

Past moves from Into the Deep (band 6) to Beneath the Surface at band 5, and joins the Balanced preset; it stays hidden in the work preset. Grief moves from band 7 to band 6 beside Roots; Deep, Shadow and Raw stay at 7. Arc borrows from the nearest depth when a depth holds only the category just played, instead of repeating it (the user).

- **Roots 3, question 231** (rewording)
  - Old: "What did you learn about money in the house you grew up in?"
  - New: "What did money, or the lack of it, do to the house you grew up in?"
  - Why: too light for Roots at band 6; same subject, heavier. Picked from three.

## Patch v7.48 — new category Attempts (#198)

A trial light category in Beneath the Surface, band 3: anything you went for, and how it went. The user's picks from 42 options; the last three chosen for real fun.

- **Attempts 1, question 511** (new)
  - New: "What were you surprisingly good at the very first time you tried it?"
- **Attempts 2, question 512** (new)
  - New: "The time you said yes before you knew how, and how you pulled it off..."
- **Attempts 3, question 513** (new)
  - New: "When did you freeze in front of a room, and how did you get out of it?"
- **Attempts 4, question 514** (new)
  - New: "What's the most ambitious thing you've tried to cook, and how did it turn out?"
- **Attempts 5, question 515** (new)
  - New: "What did you once win that nobody here would guess?"
- **Attempts 6, question 516** (new)
  - New: "What worked out when everyone, you included, expected it to fail?"
- **Attempts 7, question 517** (new)
  - New: "The second attempt that went better than the first, and what you changed..."
- **Attempts 8, question 518** (new)
  - New: "Something you quit and never once missed..."
- **Attempts 9, question 519** (new)
  - New: "Something you were told you'd never manage, and the day you did..."
- **Attempts 10, question 520** (new)
  - New: "What did you try to look cool doing, and how did that end?"
- **Attempts 11, question 521** (new)
  - New: "When did you bluff your way into somewhere you didn't belong?"
- **Attempts 12, question 522** (new)
  - New: "What's the cheekiest thing you've ever asked for and actually got?"

## Patch v7.47 — Romance 9 (#198)

- **Romance 9, question 213** (rewording)
  - Old: "Which age difference would stop you, for your own reasons — not anyone else's?"
  - New: "Which age difference would stop you, and why?"
  - Why: it invited a bare number; "why" added, and the shorter wording chosen over keeping "for your own reasons" beside it.

## Patch v7.46 — Values 3 (#197)

- **Values 3, question 510** (replacement; question 159 retired)
  - Old: "If you had to guess, how much of your life is choice and how much is circumstance?"
  - New: "Who did you once stand up for, and how did it turn out?"
  - Why: unclear, and not about principles; the slot wants a card that shows someone's inner compass, on the lighter side. Picked from five.

## Patch v7.45 — Kink 5 (#197)

- **Kink 5, question 389** (rewording)
  - Old: "Which kink once felt too far that's now just a Tuesday — and what still gives you pause on a Saturday night?"
  - New: "Which kink once felt too far that's now just a Tuesday?"
  - Why: two questions in one; the Saturday half dropped.

## Patch v7.44 — Body 12 (#184)

- **Body 12, question 509** (replacement; question 144 retired)
  - Old: "When did your body last let you down?"
  - New: "One scar you're secretly proud of..."
  - Why: the body as a being that lets you down; scars belong in Body, as something you're proud of. Reworded from three alternatives.

## Patch v7.43 — audit round 1, part 5: ten reworded, one new (#184)

- **Home 6, question 42** (rewording)
  - Old: "Which move was the hardest — and what didn't make it into the boxes?"
  - New: "Packing up a whole house: what did you find that you'd forgotten you had?"
  - Why: the same move as Past 12; split them: Home gets the packing. Picked from three.
- **Past 12, question 252** (rewording)
  - Old: "The move to a new place that changed who you were..."
  - New: "Which town or city turned you into a different person, and how?"
  - Why: the same move as Home 6; split them: Past gets the place that changed you. Picked from three.
- **Unwind 7, question 67** (rewording)
  - Old: "What does travel give you that staying home never could?"
  - New: "The thing you go looking for when you travel, and the trip where you found it..."
  - Why: why you travel, reached through a real trip, without a question word. Picked from three.
- **Flesh 10, question 358** (rewording)
  - Old: "What's something trust unlocks in bed that nothing else can?"
  - New: "Something you only do in bed once you trust someone, and the first time you did..."
  - Why: the idea and the story behind it in one card; "first" keeps it to one moment. Picked from three.
- **Mind 2, question 122** (rewording)
  - Old: "What do you consistently resist — and when does that break down?"
  - New: "You give something up, stick to it for weeks, then binge on it. Tell about your cycle."
  - Why: the example: holding out, then caving in completely. Picked from three.
- **Life 3, question 27** (rewording)
  - Old: "Who would know it was you from just one small habit, without ever seeing your face?"
  - New: "Name the little habit that's so you, people would know you by it without seeing your face."
  - Why: the habit is the answer, not the person who'd recognise it. Picked, with an addition.
- **Unwind 1, question 495** (rewording)
  - Old: "Tell about the holiday that went wrong and became the one you still talk about."
  - New: "The holiday that went wrong and became the one you still talk about..."
  - Why: "Tell about" taken out.
- **Body 6, question 499** (rewording)
  - Old: "Tell about the boldest thing you've ever done to the way you look."
  - New: "The boldest thing you've ever done to the way you look..."
  - Why: "Tell about" taken out.
- **Body 10, question 142** (rewording)
  - Old: "Tell about a time food was comfort, and a time it was a battle."
  - New: "The time food was comfort, and the time it was a battle..."
  - Why: "Tell about" taken out.
- **Past 2, question 503** (rewording)
  - Old: "Tell about a risk you took that could have gone either way."
  - New: "A risk you took that could have gone either way..."
  - Why: "Tell about" taken out.
- **Roots 5, question 508** (replacement; question 233 retired)
  - Old: "What did family holidays show you about your parents that home didn't?"
  - New: "What was expected of you growing up — and are you still trying to deliver it?"
  - Why: too light for Roots; it needed heavier. Picked from three.
- Bench: one added (Roots).

## Patch v7.42 — audit round 1, part 4: ten reworded, two new (#184)

- **Work 5, question 53** (rewording)
  - Old: "When did you first ask for a raise — and how did it go?"
  - New: "The first time you asked for a raise, and how it went..."
  - Why: a clause for those who never asked was offered; the open sentence was chosen. Picked from three.
- **Family 7, question 187** (rewording)
  - Old: "Your parents are getting old. What is that doing to you?"
  - New: "The moment you first saw one of your parents as old..."
  - Why: less hurtful for someone who has lost a parent; works in the past tense. Picked, with "Tell about" taken out.
- **Body 1, question 133** (rewording)
  - Old: "When did your body surprise you with what it could do?"
  - New: "The physical thing you did once and still can't believe you managed..."
  - Why: the body as something that acts on its own. Picked from three.
- **Body 2, question 134** (rewording)
  - Old: "When did you keep going long after your body wanted to stop?"
  - New: "When were you running on empty, and still didn't stop?"
  - Why: the body as something that wants on its own. Picked from three.
- **Body 11, question 143** (rewording)
  - Old: "Your body asks for something you routinely deny it..."
  - New: "The signal you ignored until it knocked you flat..."
  - Why: "your body asks": a body doesn't want, you do. Picked, with "Tell about" taken out.
- **Home 3, question 39** (rewording)
  - Old: "What object in your house has survived the most versions of you?"
  - New: "The object in your home that has outlasted every phase you've been through..."
  - Why: "version of you" used in many cards. Picked from three.
- **Past 7, question 247** (rewording)
  - Old: "Which version of yourself was hardest to let go of?"
  - New: "A phase of your life you didn't want to end..."
  - Why: "version of yourself" used in many cards. Picked, with "Tell about" taken out (it reads better without in nearly every card).
- **Unwind 11, question 71** (rewording)
  - Old: "What's the smallest thing that makes a day better — and where do you find it?"
  - New: "What's the smallest thing that makes a day better?"
  - Why: the second half added nothing; cut.
- **Romance 9, question 213** (rewording)
  - Old: "In a relationship, what age difference makes you hesitate, whatever anyone else thinks?"
  - New: "Which age difference would stop you, for your own reasons — not anyone else's?"
  - Why: an age gap you have a problem with yourself, not because others do. Picked from three.
- **Kink 3, question 387** (rewording)
  - Old: "What's a specific time pain, given or taken, brought pleasure along with it?"
  - New: "The pain, given or taken, that turned into pleasure..."
  - Why: "What's a specific time" is not how people talk. Picked, in plainer words.
- **Shadow 6, question 506** (replacement; question 282 retired)
  - Old: "Tell about hurting someone without meaning to."
  - New: "Who did you hurt and let believe it was an accident?"
  - Why: too light for Shadow; it needed heavier. Picked from three.
- **Wish 8, question 507** (replacement; question 152 retired)
  - Old: "What's something you own or do mainly because you once thought you'd want it?"
  - New: "The thing you'd learn if time were no object at all..."
  - Why: sat between Wish 2 and Wish 12; a new subject. Picked from three.
- Shadow has one non-question card fewer until the rewording round gives one back.

## Patch v7.41 — audit round 1, part 3: seven reworded, eight new (#184)

- **Self 8, question 104** (rewording)
  - Old: "What do you keep expecting the mirror to show you?"
  - New: "Catch yourself in a shop window. What do you notice first?"
  - Why: too cryptic; the mirror stays as the subject. Picked from three.
- **Self 11, question 107** (rewording)
  - Old: "Losing the part of your image you need the most would..."
  - New: "The part of your image you'd be lost without..."
  - Why: same subject, without a question word. Picked from three.
- **Shadow 4, question 280** (rewording)
  - Old: "People believe your presentation. What does that let you do?"
  - New: "The thing nobody suspects you of, because of how you come across..."
  - Why: same idea, plainer words than "presentation". Picked from three.
- **Values 9, question 165** (rewording)
  - Old: "What are the outer limits of your compassion?"
  - New: "Someone was suffering and you felt nothing. Who, and why?"
  - Why: the limit of your compassion, reached through a moment. Picked from three.
- **Kink 1, question 385** (rewording)
  - Old: "What's it feel like to be completely at someone's mercy — or to have them at yours?"
  - New: "In control or at their mercy: which one gets you, and when did you first know?"
  - Why: the subject: sub or dom, what it does for you, and a story. Picked from three.
- **Culture 5, question 77** (rewording)
  - Old: "What place, open to everyone, would you take someone to impress them without saying a word?"
  - New: "The street, square or building you'd walk a stranger to, just to show it off..."
  - Why: places people built that you'd show off, so no mountains; "without saying a word" dropped. Picked from three.
- **Bare 9, question 381** (rewording)
  - Old: "What's a health conversation you've avoided having, right when you should have had it?"
  - New: "The condom conversation: who usually starts it, and has it ever not happened?"
  - Why: blunter, the way Bare talks; works with one partner too. Picked from three.
- **Work 2, question 498** (replacement; question 50 retired)
  - Old: "What would you do for a living if money and status played no role at all?"
  - New: "When you stop working for good, what will you gladly never do again?"
  - Why: a stock question with a stock answer. Picked from three.
- **Body 6, question 499** (replacement; question 138 retired)
  - Old: "Which scar still carries the best story?"
  - New: "Tell about the boldest thing you've ever done to the way you look."
  - Why: Body 6 needed changing; scars may come back in another Body card. Picked from three.
- **Warm 7, question 500** (replacement; question 19 retired)
  - Old: "What's the best trouble you ever got into?"
  - New: "A word you said wrong for years, and who finally told you..."
  - Why: same ground as Warm 11, which stays. Picked from three.
- **Life 11, question 501** (replacement; question 35 retired)
  - Old: "How many unread messages are you sitting on right now — and which one are you avoiding?"
  - New: "The last thing you do before you fall asleep, every single night..."
  - Why: Life 11 and 12 were both about putting things off; Life 12 stays. Picked from three.
- **Wish 5, question 502** (replacement; question 149 retired)
  - Old: "Something on your someday list nobody would guess..."
  - New: "The deadline you've set yourself, and how close you are to it..."
  - Why: the same card as Wish 11, which stays. Picked from three.
- **Past 2, question 503** (replacement; question 242 retired)
  - Old: "Which chance meeting sent your life in a direction you'd never have picked?"
  - New: "Tell about a risk you took that could have gone either way."
  - Why: Past 1, 2 and 10 were all turning points; Past 1 stays. Picked from three.
- **Grief 1, question 504** (replacement; question 253 retired)
  - Old: "One loss you're still not finished with..."
  - New: "The goodbye you got, or the one you didn't..."
  - Why: the same card as Grief 10, which stays. Picked from three.
- **Family 1, question 505** (replacement; question 181 retired)
  - Old: "At every family get-together, you become..."
  - New: "The story your family tells at every gathering, and how true it actually is..."
  - Why: the same ground as Family 4, which stays. Picked from three.
- Bench: four added (Self, Culture, Unwind, Work).

## Patch v7.40 — audit round 1, part 2: nine cards reworded (#184)

- **Bare 8, question 380** (rewording)
  - Old: "What is something considered 'taboo' by society that you actually find quite appealing?"
  - New: "Society calls it wrong, and it turns you on anyway. What is it?"
  - Why: same point (what you like in sex that society finds hard to swallow), in plainer words. Picked from three.
- **Body 10, question 142** (rewording)
  - Old: "What's your actual relationship with food?"
  - New: "Tell about a time food was comfort, and a time it was a battle."
  - Why: same subject, as something that happened instead of a theory about yourself. Picked from three.
- **Us: Friends 5, question 317** (rewording)
  - Old: "How has this friendship changed you?"
  - New: "What have you dared because of me that you'd never have done alone?"
  - Why: same subject, pointed at something concrete. Picked from three.
- **Connect 7, question 115** (rewording)
  - Old: "Do you tend to over-explain or under-explain — and what does that cost you?"
  - New: "Too much or too little: what do people say about how you talk, and are they right?"
  - Why: same subject (talking too much or too little), said so people recognise it. Picked from three.
- **Kink 6, question 390** (rewording)
  - Old: "Is there a kink or fantasy you have that you've never fully acted on?"
  - New: "Name a fantasy you've kept to yourself — and what it would take to try it."
  - Why: so the card can't end on a yes. Picked from three.
- **Work 9, question 57** (rewording)
  - Old: "You're genuinely talented at something you'd never turn into a profession..."
  - New: "Name the thing you're seriously good at that you'd never let anyone pay you for."
  - Why: same subject, new words. Picked from three.
- **Wish 3, question 147** (rewording)
  - Old: "What have you been postponing that isn't really about time?"
  - New: "Something you really want to do keeps sliding to next year. What's in the way, honestly?"
  - Why: same subject (something you want to do and keep pushing back, and why). Picked from three.
- **Attract 4, question 196** (rewording)
  - Old: "You tell yourself you have a type — do the people you end up with actually have those traits?"
  - New: "Looks aside, what kind of person do you fall for — and does that match who you pick?"
  - Why: about character, not looks; the claimed type against who you pick stays. Picked from three.
- **Family 4, question 184** (rewording)
  - Old: "Where does your family still see an old version of you?"
  - New: "The old you that your family can't quite let go of..."
  - Why: the "Where" read oddly; same subject. Picked from three.
- Bench: one added (Attract).

## Patch v7.39 — audit round 1: Unwind 1, Spirit 3, Carnal 3, Flesh 8 (#184)

- **Unwind 1, question 495** (replacement; question 61 retired)
  - Old: "What have you built, cooked, or fixed that you're still a little proud of?"
  - New: "Tell about the holiday that went wrong and became the one you still talk about."
  - Why: overlapped Quick 1 and Warm 9 and listed the answers for the player. Picked from three.
- **Spirit 3, question 496** (replacement; question 219 retired)
  - Old: "If you could ask one question about what happens after we die, what would it be?"
  - New: "Do you call yourself lucky — and what's your evidence?"
  - Why: an "if you could" device that asked for a clever question instead of the person. Picked from three.
- **Carnal 3, question 497** (replacement; question 363 retired)
  - Old: "Think of the best sex you've had and some you've forgotten. What separated them?"
  - New: "How has the way you have sex changed since you started?"
  - Why: same subject as Carnal 2, which stays (the more fun of the two). Picked from three; checked that no card asks it yet. Carnal has one non-question card fewer until the rewording round gives one back.
- **Flesh 8, question 356** (rewording)
  - Old: "How much affection with a partner are you comfortable showing in front of people?"
  - New: "Affection in public — where is your line, for yourself and for the couple next to you?"
  - Why: same subject (how much public affection you agree with); the answer was an amount. Picked from three.

## Patch v7.38 — cards that ask in more ways, first three (#184)

- **Quick 4, question 4** (rewording)
  - Old: "Which drawer in your house is the disgrace?"
  - New: "The drawer in your house that's a disgrace..."
  - Why: the deck leans on question words (about seven cards in ten open with one); same subject as an open sentence. Picked from three.
- **Work 4, question 52** (rewording)
  - Old: "What's the strangest job you've ever had?"
  - New: "The strangest job you've ever had..."
  - Why: one of four "What's the strangest…" cards; same subject as an open sentence. Picked from three.
- **Self 12, question 108** (rewording)
  - Old: "Which ordinary thing scares you more than it should?"
  - New: "Something perfectly ordinary scares you more than it should. What?"
  - Why: same subject as a statement with a short ask. Picked from three.

## Patch v7.20 — category scope rework round 3: Connect, Friendship, Romance, Family

- **Connect 1**
  - Old: "How do you show someone they matter to you — the actual method?"
  - New: "What's the smallest thing you've done for someone that they still bring up years later?"
  - Why: Connect looked only inward; round 3 widens it to how you connect with anyone (strangers, neighbours, old acquaintances), so this slot moves from reflection to a concrete story. The old card is removed, not benched.
- **Connect 2**
  - Old: "When did being needed stop feeling good?"
  - New: "Where were you when a conversation with someone you'd just met went far deeper than either of you planned?"
  - Why: Connect looked only inward; round 3 widens it to how you connect with anyone (strangers, neighbours, old acquaintances), so this slot moves from reflection to a concrete story. The old card is removed, not benched.
- **Connect 6**
  - Old: "What do you do when you feel misunderstood — and does it work?"
  - New: "What do you say easily in a message or a phone call that you'd never get out face to face?"
  - Why: Connect looked only inward; round 3 widens it to how you connect with anyone (strangers, neighbours, old acquaintances), so this slot moves from reflection to a concrete story. The old card is removed, not benched.
- **Connect 8**
  - Old: "What's the one thing someone could do that would make you feel instantly safe with them?"
  - New: "What story have you made up about someone you see every day but have never really spoken to?"
  - Why: Connect looked only inward; round 3 widens it to how you connect with anyone (strangers, neighbours, old acquaintances), so this slot moves from reflection to a concrete story. The old card is removed, not benched.
- **Connect 10**
  - Old: "Do you apologize first even when you're not sure you're wrong, just to end it?"
  - New: "Who did you pick straight back up with after years apart, as if no time had passed?"
  - Why: Connect looked only inward; round 3 widens it to how you connect with anyone (strangers, neighbours, old acquaintances), so this slot moves from reflection to a concrete story. The old card is removed, not benched.
- **Friendship 6**
  - Old: "One friend deserves a better version of you..."
  - New: "How did you meet your closest friend, and how close did you come to never meeting at all?"
  - Why: Friendship had four "what kind of friend are you" cards; round 3 turns the category toward how friends were found, kept and shared. The old card is removed, not benched.
- **Friendship 9**
  - Old: "Do you trust by default and sometimes get burned, or trust slowly and rarely get surprised?"
  - New: "How did the friends you see together end up as a group?"
  - Why: Friendship had four "what kind of friend are you" cards; round 3 turns the category toward how friends were found, kept and shared. The old card is removed, not benched.
- **Friendship 10**
  - Old: "The friend I'd call when I'm in real trouble is..."
  - New: "What do you always do with one particular friend that you'd never do with anyone else?"
  - Why: Friendship had four "what kind of friend are you" cards; round 3 turns the category toward how friends were found, kept and shared. The old card is removed, not benched.
- **Friendship 12**
  - Old: "Are you a better friend now than ten years ago — by whose measure?"
  - New: "What still holds you together with the friend who has known you the longest?"
  - Why: Friendship had four "what kind of friend are you" cards; round 3 turns the category toward how friends were found, kept and shared. The old card is removed, not benched.
- **Romance 4**
  - Old: "Previous partners undervalued something you offer in love..."
  - New: "Tell about your best first date, and the moment you knew it was going well."
  - Why: Romance was pattern-heavy and had the first-move overlap with Connect 4; round 3 brings in stories (dates, exes, weddings). The old card is removed, not benched.
- **Romance 5**
  - Old: "What has a relationship given you that you didn't know you needed?"
  - New: "What habit did you pick up from an ex and never drop?"
  - Why: Romance was pattern-heavy and had the first-move overlap with Connect 4; round 3 brings in stories (dates, exes, weddings). The old card is removed, not benched.
- **Romance 9**
  - Old: "Do you make the first move, or make sure you get chosen?"
  - New: "What's the best wedding speech you've ever heard, or the worst?"
  - Why: Romance was pattern-heavy and had the first-move overlap with Connect 4; round 3 brings in stories (dates, exes, weddings). The old card is removed, not benched.
- **Family 1**
  - Old: "Which family relationship costs you the most — and what does it give back?"
  - New: "What happens at every family get-together, without fail?"
  - Why: Family was heavy and leaned into Roots' past; round 3 makes it lighter and about the family as it is now. The old card is removed, not benched.
- **Family 3**
  - Old: "What did a parent give you that you only learned to value late?"
  - New: "What surprised you most the first time you spent real time with someone else's family?"
  - Why: Family was heavy and leaned into Roots' past; round 3 makes it lighter and about the family as it is now. The old card is removed, not benched.
- **Family 10**
  - Old: "How much do you choose your family — and how much do you just endure them?"
  - New: "What help from your family have you turned down, and why?"
  - Why: Family was heavy and leaned into Roots' past; round 3 makes it lighter and about the family as it is now. The old card is removed, not benched.

- Bench: Friendship "What happened when friends from different parts of your life finally met?" added (benched, round 3 2026-10-23).
- Writer briefs added for Connect, Friendship, Romance and Family (WRITER BRIEFS).

## Patch v7.37 — the long cards shortened, part 3: Kink 5 (#122)

- **Kink 5**
  - Old: "What once felt too far in bed that's now just a Tuesday — and what still gives you pause on a Saturday night?"
  - New: "Which kink once felt too far that's now just a Tuesday — and what still gives you pause on a Saturday night?"
  - Why: it's about the contrast and doesn't have to be about in bed. 108 characters, kept over 95 on purpose: the Saturday-night half is the contrast.
- All 15 cards over 95 are settled; Kink 5 is the one card allowed over 95.

## Patch v7.36 — the long cards shortened, part 2 (#122)

- **Kink 4**
  - Old: "Who in your normal life knows about the kinky side of you — do they understand, and who will never find out?"
  - New: "Who outside the bedroom knows about your kinky side — and do they understand?"
  - Why: over 95 characters (108). Picked (alternative 3) with their addition "and do they understand?", 77 characters.
- **World 5**
  - Old: "Which law or decision from above landed right in your own life — and did you understand why it is there?"
  - New: "Which law has touched your own life the most — and did you get why it's there?"
  - Why: over 95 characters (104). Picked (alternative 3) with the understand-why half put back at their request, 78 characters.
- Still open: Kink 5.

## Patch v7.35 — the long cards shortened, part 1 (#122)

- **Body 7**
  - Old: "Which part of your body do you like keeping to yourself, and which part is happily on display for the general public?"
  - New: "Which part of your body do you keep to yourself, and which is happily on display for everyone?"
  - Why: over 95 characters (117); a question should be quick to read. Picked, 94 characters.
- **Attract 4**
  - Old: "You tell yourself you have a type — does that correspond with the traits you see in the person you end up with?"
  - New: "You tell yourself you have a type — do the people you end up with actually have those traits?"
  - Why: over 95 characters (111); a question should be quick to read. Picked, 93 characters.
- **Carnal 5**
  - Old: "When did you last do something in bed on pure instinct, without thinking it through — and how did it turn out?"
  - New: "What did you last do in bed on pure instinct?"
  - Why: over 95 characters (110); a question should be quick to read. Picked, 45 characters.
- **Connect 2**
  - Old: "Where were you when a conversation with someone you'd just met went far deeper than either of you planned?"
  - New: "When did a talk with someone you'd just met go far deeper than either of you planned?"
  - Why: over 95 characters (106); a question should be quick to read. Picked, 85 characters.
- **Culture 5**
  - Old: "What's a place, open to everyone, you'd take someone if you wanted to impress them without saying a word?"
  - New: "What place, open to everyone, would you take someone to impress them without saying a word?"
  - Why: over 95 characters (105); a question should be quick to read. Picked, 91 characters.
- **Attract 1**
  - Old: "Tell about the moment you realised someone was flirting with you — how long did it take you to notice?"
  - New: "What finally made the penny drop that someone was flirting with you?"
  - Why: over 95 characters (102); a question should be quick to read. Picked, 68 characters.
- **Attract 6**
  - Old: "Which outfit on someone else has never failed on you — and is it the outfit, or the person wearing it?"
  - New: "Which outfit on someone else never fails on you?"
  - Why: over 95 characters (102); a question should be quick to read. Picked, 48 characters.
- **Values 12**
  - Old: "Where in your life do you let someone have power over you that you never actually agreed to give them?"
  - New: "Who has power over you that you never agreed to?"
  - Why: over 95 characters (102); a question should be quick to read. Picked, 48 characters.
- **Bare 10**
  - Old: "Where do you actually meet the people you end up sleeping with — and has that changed over the years?"
  - New: "Where do you actually meet the people you end up sleeping with — and has that changed?"
  - Why: over 95 characters (101); a question should be quick to read. Picked, 86 characters.
- **Romance 9**
  - Old: "In a relationship, what age difference makes you hesitate, no matter what anyone else would think?"
  - New: "In a relationship, what age difference makes you hesitate, whatever anyone else thinks?"
  - Why: over 95 characters (98); a question should be quick to read. Picked, 87 characters.
- **Values 3**
  - Old: "If you had to guess, what percentage of your life is choice, and what percentage is circumstance?"
  - New: "If you had to guess, how much of your life is choice and how much is circumstance?"
  - Why: over 95 characters (97); a question should be quick to read. Picked, 82 characters.
- **Bare 11**
  - Old: "Where has sex taken you that was breathtaking — or completely absurd — and how did you get there?"
  - New: "Where's the most breathtaking or absurd place you've had sex?"
  - Why: over 95 characters (97); a question should be quick to read. Picked, 61 characters.
- Still open: Kink 4 and World 5 (the user's edits to confirm) and Kink 5 (the user rejected all three: it's about the contrast, not only in bed).

## Patch v7.34 — Flesh 8 shortened (#107)

- **Flesh 8**
  - Old: "How much affection with a partner are you comfortable showing in front of people — and what's the furthest you actually went?"
  - New: "How much affection with a partner are you comfortable showing in front of people?"
  - Why: the second half isn't needed.

## Patch v7.33 — Wildcards (#76)

- **Wildcard** (a new kind of card: no category, no chapter, not counted in the deck; lives in `WILDCARD_QUESTIONS` in `categories.js`, not in `questions.js`)
  - New: "Ask anyone here the question you've been saving."
  - New: "Ask someone at the table what you really want to know."
  - Why: a card that tells the player to ask their own question. About every second normal hand carries at most one, never first; none in Coworkers, New people or the fixed sets; a switch in The Deck turns them off.

## Patch v7.32 — Unwind 6 (#77, two cards asking the same thing)

- **Unwind 6**
  - Old: "Is there a place or moment you feel free enough to actually dance, even badly?"
  - New: "Where's the best place you've ever danced, and who was there?"
  - Why: it assumed you'd feel awkward, and sat on the same subject as Body 3; a dance card stays in Unwind as a story.
- The overlap check is complete: four of the six old overlaps were already gone, two fixed here.

## Patch v7.31 — Us: Intimate 1 (#77, two cards asking the same thing)

- **Us: Intimate 1**
  - Old: "What do you think I want from you that I haven't asked for?"
  - New: "What did you learn about me in bed that surprised you?"
  - Why: the same question as Us: Intimate 10, from the other side; 10 stays.
- Bench: two Us: Intimate alternatives, on the user's word.

## Patch v7.30 — global check, part 3: Body 3 and 5 (#67)

- **Body 3**
  - Old: "When did you last move purely for the joy of it — no goal, no fitness?"
  - New: "I move just for the joy of it when..."
  - Why: Below Body's band; now a story about you, not "your body".
- **Body 5**
  - Old: "Point to where you carry your tension right now."
  - New: "The moment I first felt proud of how I look..."
  - Why: Weak; now a story about how you see yourself.
- The global check is complete.

## Patch v7.29 — global check, part 2: Self 11, Romance 12, Mind 12, Kink 7, World 11 (#67)

- **Self 11**
  - Old: "If you couldn't mention what you do all day, how would you introduce yourself?"
  - New: "Losing the part of your image you need the most would..."
  - Why: Below Self's band; new direction: what you blow up into your identity.
- **Romance 12**
  - Old: "What's the most romantic thing you've attempted that failed completely?"
  - New: "The one that got away, and whether they really did..."
  - Why: Below Romance's new band 4; a fully different direction.
- **Mind 12**
  - Old: "What are you like at three in the morning?"
  - New: "The version of you that shows up at three in the morning..."
  - Why: Mind had no card that isn't a question (house style 13).
- **Kink 7**
  - Old: "What kind of words instantly turn you on?"
  - New: "Quote the words that turned you on instantly."
  - Why: Kink had no card that isn't a question; it invites the player to quote them, in the past.
- **World 11**
  - Old: "What fact about the universe or nature still blows your mind?"
  - New: "The fact about nature that still blows your mind..."
  - Why: World had no card that isn't a question; narrowed to nature.

## Patch v7.28 — global check, part 1: Family, Roots, Us: Friends, Wish (#67)

- **Family 1**
  - Old: "What happens at every family get-together, without fail?"
  - New: "At every family get-together, you become..."
  - Why: Too light for Family's new band 4 (global check).
- **Family 5**
  - Old: "What does your family argue about that doesn't matter at all?"
  - New: "The silly argument your family keeps having, and what's underneath it..."
  - Why: Too light for band 4 (global check).
- **Roots 5**
  - Old: "Where did your family go on holiday — and what always went wrong?"
  - New: "What did family holidays show you about your parents that home didn't?"
  - Why: Roots made deeper: a deep version of Past (global check).
- **Roots 7**
  - Old: "Who from school could still make you feel like a kid again if you ran into them today?"
  - New: "Who from school still decides, a little, how you feel about yourself?"
  - Why: Roots made deeper. One alternative benched.
- **Roots 9**
  - Old: "What did you play with until it fell apart?"
  - New: "What comforted you as a kid, and what do you reach for now instead?"
  - Why: Roots made deeper.
- **Roots 10**
  - Old: "What's the oldest thing you still own from your childhood?"
  - New: "What from your childhood can't you throw away, and why not?"
  - Why: Roots made deeper, same subject.
- **Roots 12**
  - Old: "Which of your grandparents' lives would make a good film?"
  - New: "Which of your grandparents' choices is still shaping your life?"
  - Why: Roots made deeper. One alternative benched.
- **Us: Friends 6**
  - Old: "What's your favourite story about us that you tell other people?"
  - New: "The story about us you love telling other people..."
  - Why: Us: Friends had no card that isn't a question (house style 13).
- **Wish 5**
  - Old: "What's the oddest thing on your someday list?"
  - New: "Something on your someday list nobody would guess..."
  - Why: Wish had no card that isn't a question (house style 13).
- House style 12 softened: "me" only where it works better; "us" is fine.
- Bench: two Roots alternatives, on the user's word.

## Patch v7.27 — depth bands: Body, Romance and Family 5 → 4 (global check, #67)

- Their cards had become lighter and more concrete in the rounds; the user moved the bands instead of the cards. Family 7 sitting above the new band is accepted.

## Patch v7.26 — round 8, part 2: new category Us: Colleagues

- New category **Us: Colleagues** in the Between Us chapter: line "About working together, directly", colour periwinkle #9fb0d6 (the user picked from two mockup rounds), band 4. On in Coworkers and Everything, available in Balanced.
- Its twelve cards, each picked by the user in these exact words:
  1. "Which day at work will we both never forget?"
  2. "What would you steal from the way I work?"
  3. "Which habit of mine at work makes you smile?"
  4. "What do you think I hold back at work?"
  5. "What would we do differently if we had to start this job over together?"
  6. "What do you think I'm afraid of at work?"
  7. "What does work look like from where you sit that I never see?"
  8. "What do we never talk about at work that we probably should?"
  9. "Name the disagreement we had that made us work better."
  10. "Tell about the time we were a great team."
  11. "What do we still have to figure out about working together?"
  12. "What do we do differently when it's just the two of us?"
- Writer brief added (WRITER BRIEFS).

## Patch v7.25 — category scope rework round 8, part 1: Between Us, Us: Friends, Us: Love

- **Between Us 12**
  - Old: "What would you tell me if you knew I could actually hear it right now?"
  - New: "Name a trait of mine you'd borrow for a week."
  - Why: The same unsaid thing as Between Us 2.
- **Us: Friends 7**
  - Old: "What would end this friendship?"
  - New: "When did I let you down, and did I ever know?"
  - Why: Above the band: a heavy hypothetical.
- **Us: Friends 10**
  - Old: "When have I made you laugh hardest?"
  - New: "What's our running joke, and where did it start?"
  - Why: Below the band. Two alternatives benched.
- Between Us app line: "About this specific moment, between the two of you" → "About each other, directly".
- Us: Love depth band 4 → 5 (the user), so its deepest cards stay within one step.
- Writer briefs added for Between Us, Us: Friends and Us: Love.
- Bench: two Us: Friends alternatives, on the user's word.
- Us: Colleagues (new category) follows in part 2.

## Patch v7.24 — category scope rework round 7: Arrive (Quick, Warm) and Unwind 5

- **Quick 3**
  - Old: "What's your greatest extravagance?"
  - New: "Which thing you own cost far too much, and you'd buy it again tomorrow?"
  - Why: Lifted from the Proust Questionnaire; it should draw the same kind of answer (the car, the boots, the shiny things).
- **Quick 11**
  - Old: "Which season fits you best — and how does it show?"
  - New: "Which season fits you best?"
  - Why: The second half made you stop and think; dropped.
- **Warm 7**
  - Old: "Is there something you're genuinely bad at that you still refuse to stop doing?"
  - New: "What's the best trouble you ever got into?"
  - Why: Merged with Unwind 5. New card comes off the bench.
- **Unwind 5**
  - Old: "What's something you practice that you'll probably never master — and keep doing anyway?"
  - New: "What do you keep doing for the joy of it, knowing you'll never be any good?"
  - Why: Merged with Warm 7, keeping the best of both.
- App lines unchanged (Warm's alliteration kept by the user).
- Writer briefs added for Quick and Warm.
- Bench: one added (Quick), one taken into the deck (Warm 7).

## Patch v7.23 — category scope rework round 6: After Dark (Carnal, Bare, Flesh) and Romance 9

- **Carnal 3**
  - Old: "What's a moment in bed you felt truly desired — not just touched?"
  - New: "Think of the best sex you've had and some you've forgotten. What separated them?"
  - Why: Hard to answer; Carnal is about sex itself, good, bad and between.
- **Carnal 4**
  - Old: "What's your sexual superpower — and the night it proved you right?"
  - New: "Ask anyone you've slept with, and they'd say your strength as a lover is..."
  - Why: "Superpower" is a borrowed device; the card asks for a quality as a lover, not a technique.
- **Carnal 6**
  - Old: "What's a sound someone's made in bed that you still think about?"
  - New: "Which moment in bed replays in your head more than any other?"
  - Why: Broadened (not everyone makes sounds). Old card benched.
- **Carnal 7**
  - Old: "What's something a partner's done in bed that turned you on in a way you didn't expect — and how did you respond?"
  - New: "What makes sex feel wrong, even when nothing is technically wrong?"
  - Why: Same story as Flesh 2.
- **Carnal 9**
  - Old: "When does sex stop being about you — and is that a good thing?"
  - New: "Oral: what do you love most about giving it, or getting it?"
  - Why: Abstract, no ready answer.
- **Carnal 12**
  - Old: "What kind of erotica — written, told, or visual — pulls you in, and what does that tell you about your own taste?"
  - New: "Tell about the first time with someone new after a long relationship."
  - Why: Second porn/erotica card, list of three, mirror device.
- **Bare 3**
  - Old: "When has your body not done what you wanted in bed — and what did you do?"
  - New: "Tell about a time in bed when you just couldn't, and how the other person took it."
  - Why: Bare needs a "we're only human" card.
- **Bare 9**
  - Old: "In a relationship, what age difference makes you hesitate, no matter what anyone else would think?"
  - New: "What's a health conversation you've avoided having, right when you should have had it?"
  - Why: The age-gap card moves to Romance 9. New card comes off the bench.
- **Romance 9**
  - Old: "What's the best wedding speech you've ever heard, or the worst?"
  - New: "In a relationship, what age difference makes you hesitate, no matter what anyone else would think?"
  - Why: Far below Romance's band and not about your own love life; the age-gap card moves here from Bare 9.
- **Flesh 4**
  - Old: "Walk me through undressing someone — the order, the pace, what you notice."
  - New: "Describe undressing someone — the order, the pace, what you notice."
  - Why: Without "me".
- **Flesh 6**
  - Old: "A kiss you can still feel when you think of it — take me there."
  - New: "A kiss you can still feel when you think of it..."
  - Why: Without "take me there".
- **Flesh 7**
  - Old: "Still fully dressed, nothing removed yet — what's the most charged that moment has ever gotten for you?"
  - New: "A hotel room, far from home: what comes out in you that stays hidden at home?"
  - Why: Too close to Flesh 1.
- **Flesh 9**
  - Old: "Your hands on someone's body — where do they go first, and where do they linger?"
  - New: "When did sex last feel like play — and what made it that way?"
  - Why: Second pure touch card next to Flesh 1. Old card benched; new card comes off the bench.
- Writer briefs updated: Carnal loses "the training wheels come off" and gains four lines; Bare is "facts, figures and confessions", loses the party-game lines, gains six; a taboo can be a Bare confession; at most one Flesh card about touch.
- Bench: three added on the user's word (Carnal, Flesh, Bare), two taken into the deck (Flesh 9, Bare 9).
- Other replaced cards are removed, not benched.

## Patch v7.22 — category scope rework round 5: Past, Deep, Raw, Shadow, Grief (plus Self 8, Body 6)

- **Self 8**
  - Old: "How old do you expect the face in the mirror to be?"
  - New: "What do you keep expecting the mirror to show you?"
  - Why: Reach what the gap means (self-image), not just the age.
- **Body 6**
  - Old: "What did pain teach you that you couldn't have learned any other way?"
  - New: "Which scar still carries the best story?"
  - Why: A lesson, not a moment. The scar card moves in from Past 10.
- **Past 2**
  - Old: "What phase are you in that you can already tell you'll look back on?"
  - New: "Which chance meeting sent your life in a direction you'd never have picked?"
  - Why: Below Past's band.
- **Past 9**
  - Old: "What's the best trouble you ever got into?"
  - New: "Which bridge did you burn on purpose, and do you regret it?"
  - Why: Below Past's band. Old card benched for Warm.
- **Past 10**
  - Old: "Which scar still carries the best story?"
  - New: "The night everything changed, though you didn't know it yet..."
  - Why: Moves to Body 6.
- **Past 12**
  - Old: "If your younger self could see your life right now, what would surprise them most?"
  - New: "The move to a new place that changed who you were..."
  - Why: Doubled Wish 4.
- **Deep 2**
  - Old: "What do you do differently the moment you know you're being watched?"
  - New: "The regret you've never said out loud..."
  - Why: One of three performing cards (with Raw 6 and Shadow 4).
- **Deep 4**
  - Old: "Who left your life better than they found it?"
  - New: "Name the person who changed your life just by believing in you."
  - Why: Below Deep's band; it needed to go deeper. Old card benched for Connect.
- **Deep 6**
  - Old: "If you could rerun one conversation from your life, which one?"
  - New: "When did you last let someone see you struggling?"
  - Why: Below Deep's band. New card comes off the bench.
- **Deep 7**
  - Old: "What did failing teach you that success couldn't have?"
  - New: "Tell about a kindness you got when you didn't think you deserved it."
  - Why: Doubled Past 8.
- **Deep 11**
  - Old: "Which conversation do you keep having — in different rooms, with different people?"
  - New: "What are you afraid people would leave over, if they really knew you?"
  - Why: Close to Deep 6, and abstract.
- **Raw 2**
  - Old: "Right now you want — first answer, no editing."
  - New: "Name what you're carrying this week that nobody here knows about."
  - Why: Below Raw's band.
- **Raw 7**
  - Old: "Whose way of living makes you question your own choices?"
  - New: "Say what you're most afraid is true about your life right now."
  - Why: Not about right now.
- **Raw 12**
  - Old: "What's something you've decided isn't worth saying — but haven't fully let go of?"
  - New: "What are you hoping nobody here notices about you tonight?"
  - Why: Doubled Raw 1.
- **Shadow 3**
  - Old: "The you that comes out at your worst — honestly..."
  - New: "Someone's failure you secretly enjoyed..."
  - Why: The general version of Shadow 2 and Shadow 8.
- **Shadow 5**
  - Old: "Which emotion do you fake best?"
  - New: "What feeling do you cover so well that even the people closest to you have never seen it?"
  - Why: Subtler, reaching what's underneath that you don't want to show.
- **Shadow 9**
  - Old: "What would make you safeword out of life, if life had one?"
  - New: "When did you win in a way you're not proud of?"
  - Why: Borrowed device from Kink, cryptic, despair rather than harm.
- **Grief 6**
  - Old: "What did grief change about what you find important?"
  - New: "Tell about something a loss finally pushed you to do."
  - Why: A summary rather than a moment; keeps the premise of what you changed after grief.
- **Grief 7**
  - Old: "What do you do with grief — do you move through it, around it, or does it move through you?"
  - New: "Who did you lose while they were still alive?"
  - Why: Doubled Grief 4, and a list of three.
- App lines: Past "The chapters that made you", Deep "What you need, and who you let see it", Raw "Tonight, unfiltered", Shadow "The side of you that does the damage". Grief unchanged.
- Writer briefs added for Past, Deep, Raw, Shadow and Grief (WRITER BRIEFS).
- Bench: three cards added (Warm, Connect, Shadow), Deep struggling card taken off (now Deep 6).
- Other replaced cards are removed, not benched.

## Patch v7.21 — category scope rework round 4: Self, Mind, Values

- **Self 6**
  - Old: "When has having power over someone made you kinder, not crueler?"
  - New: "Which moment do you replay because you handled it exactly right?"
  - Why: Power over other people is Values' ground; this slot moves to a concrete moment the player handled well. The old card is removed, not benched.
- **Self 9**
  - Old: "What have you had to accept that you never chose?"
  - New: "Which small battle with yourself have you finally won?"
  - Why: Too heavy for Self, and close to Deep 10 and Values 3. The old card is removed, not benched.
- **Self 11**
  - Old: "What's something true about you that took far too long to notice?"
  - New: "If you couldn't mention what you do all day, how would you introduce yourself?"
  - Why: An abstract twin of Self 4. The old card is removed, not benched.
- **Self 12**
  - Old: "What do you come back to after everything else falls away?"
  - New: "Which ordinary thing scares you more than it should?"
  - Why: Too abstract. The old card is removed, not benched.
- **Mind 4**
  - Old: "Which of your memories do you suspect you've quietly rewritten over the years?"
  - New: "What's the strangest dream you still remember?"
  - Why: Doubled Mind 9's memory card. The old card is removed, not benched.
- **Mind 8**
  - Old: "What's the last thing that annoyed you that you'd be a little embarrassed to admit annoyed you?"
  - New: "What useless thing do you remember perfectly?"
  - Why: A feeling rather than a story, and it overlapped Raw 8. The old card is removed, not benched.
- **Mind 10**
  - Old: "What do you keep understanding differently each time you think you've worked it out?"
  - New: "What small decision takes you far longer than it should?"
  - Why: Too abstract. The old card is removed, not benched.
- **Values 2**
  - Old: "Which of your values survives worst under pressure?"
  - New: "Who's the most decent person you know, and what makes them so?"
  - Why: An abstract audit that overlapped Shadow 10. The old card is removed, not benched.

- **Values 8**
  - Old: "What can having money make disappear that not having it can't?"
  - New: "Who did you judge harshly and turn out to be completely wrong about?"
  - Why: Cryptic, and one of three money cards (with Roots 3 and Past 5). The old card is removed, not benched.
- Mind app line: "Your mind's habits, good and strange" → "How your head actually works".
- Writer briefs added for Self, Mind and Values (WRITER BRIEFS).
- **Self 8**
  - Old: "A time you completely lost your footing — what held, and what did you rebuild first?"
  - New: "How old do you expect the face in the mirror to be?"
  - Why: A turning point, which is Past's ground, and it doubled Past 3. The new card's idea: most people feel younger than they look. The old card is removed, not benched.

## Patch v7.19 — Bare 1, Kink 4, Body 2

- **Bare 1**
  - Old: "Who in your normal life knows about this side of you — do they understand, and who will never find out?"
  - New: "How many toys do you own — and which one actually gets used?"
  - Why: "this side of you" lost its meaning when Abyss retired, so the card moved to Kink as "the kinky side of you"; toys return to Bare as a facts card.
- **Kink 4**
  - Old: "Alone or with someone — what does a toy give you that you otherwise wouldn't get?"
  - New: "Who in your normal life knows about the kinky side of you — do they understand, and who will never find out?"
  - Why: the toy card was a feeling rather than a confession; the old Bare 1 card moves here, reworded. The old card is removed, not benched.
- **Body 2**
  - Old: "When did you last trust your body completely — what were you doing?"
  - New: "When did you keep going long after your body wanted to stop?"
  - Why: it was one of four "what my body can or can't do" cards; the new one is endurance.

## Patch v7.18 — category scope rework round 2: Culture, Roots, Wish, Work, Spirit, Body

- **Culture 6**
  - Old: "Do you use music to feel more, or to feel less?"
  - New: "Which everyday object is so well made it makes you happy every time you use it?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Culture 10**
  - Old: "When did beauty catch you completely unprepared?"
  - New: "Which building in the world would you most like to spend a night in?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Culture 12**
  - Old: "What's a story you've stretched out on purpose, just to keep it going a little longer?"
  - New: "What's the best thing you've ever seen live — a concert, a play, a match?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Roots 5**
  - Old: "What did your upbringing give you that you're glad of?"
  - New: "Where did your family go on holiday — and what always went wrong?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Roots 10**
  - Old: "What did you learn about love from watching your parents?"
  - New: "What's the oldest thing you still own from your childhood?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Roots 12**
  - Old: "Which adult from your childhood were you never quite safe with?"
  - New: "Which of your grandparents' lives would make a good film?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Wish 4**
  - Old: "Which longing have you domesticated into a hobby?"
  - New: "What did little you think your life would look like by now?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Wish 5**
  - Old: "What's the gap between your current life and the one part of you expects?"
  - New: "What's the oddest thing on your someday list?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Wish 6**
  - Old: "What have you been quietly rooting for, in your own life?"
  - New: "What are you saving up for right now?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Wish 8**
  - Old: "What's a life you've seen from the outside and thought: "how did they end up there?""
  - New: "What's something you own or do mainly because you once thought you'd want it?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Wish 10**
  - Old: "What do you want for someone else that you can't give them?"
  - New: "Which person you admire are you secretly trying to become a bit more like?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Work 2**
  - Old: "What would you do professionally if status played no role at all?"
  - New: "What would you do for a living if money and status played no role at all?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Work 5**
  - Old: "Has your idea of success survived contact with reality?"
  - New: "When did you first ask for a raise — and how did it go?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Work 7**
  - Old: "Is ambition something you have or something that has you?"
  - New: "Which colleague would you start a company with tomorrow?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Work 11**
  - Old: "Stop working today, or never be allowed to stop — which scares you more?"
  - New: "What part of your job would surprise someone who followed you around for a day?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Spirit 2**
  - Old: "Is your life meaningful right now — and how do you know?"
  - New: "Which superstition do you follow even though you know better?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Spirit 3**
  - Old: "What's your working relationship with death, right now?"
  - New: "If you could ask one question about what happens after we die, what would it be?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Spirit 7**
  - Old: "Who did something special for you recently that you never properly thanked them for?"
  - New: "Which religious ceremony that wasn't yours has stayed with you?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Spirit 9**
  - Old: "When were you last completely present — nothing to fix, nothing to plan?"
  - New: "Where do you want to end up when you're gone — buried, scattered, somewhere specific?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Spirit 10**
  - Old: "What physical practice has brought you closest to something spiritual?"
  - New: "What have you given up on purpose for a while — and what did it give you?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- **Body 9**
  - Old: "What is your body better at now than it has ever been?"
  - New: "What's the best physical feeling you know that's not sexual?"
  - Why: category scope rework round 2; the old card was off-scope, abstract or repeated a theme.
- Body 2 unchanged (the user has not picked yet; small follow-up).
- Bench: two Culture cards and one Work card added (the user asked to bench). Replaced cards are removed, not benched.
- Writer briefs added for Culture, Roots, Wish, Work, Spirit, Body and Unwind.

## Patch v7.17 — Abyss retired; its three cards move to Kink and Bare; writer briefs added

- **Kink 5**
  - Old: "What do you still keep quiet about in bed, and what makes you keep it that way?"
  - New: "What once felt too far in bed that's now just a Tuesday — and what still gives you pause on a Saturday night?" (was Abyss 1)
  - Why: Abyss is retired (no fun, no place of its own); its strongest cards move into the categories that fit.
- **Bare 1**
  - Old: "Where does sex actually land on the list of things that matter to you?"
  - New: "Who in your normal life knows about this side of you — do they understand, and who will never find out?" (was Abyss 11)
  - Why: as above.
- **Bare 8**
  - Old: "What does sexual fulfilment feel like — and do you have it now?"
  - New: "What is something considered 'taboo' by society that you actually find quite appealing?" (was Abyss 12)
  - Why: as above.
- **Abyss 2–10** removed (nine cards, not benched; Abyss 1, 11 and 12 moved as above). Category name goes to the ARCHIVE.
- Writer briefs now exist for Life, Home, World, Attract, Flesh, Carnal, Bare, Kink and Us: Intimate (new WRITER BRIEFS section, between BENCH and the NOTE/HOUSE STYLE sections).

## Patch v7.16 — Bare 10 replaced

- **Bare 10**
  - Old: "Tell the story of the most outrageous sexual situation you've found yourself in."
  - New: "Where do you actually meet the people you end up sleeping with — and has that changed over the years?"
  - Why: grown-up Bare — where you meet people, not how many (kept clear of Bare 6, the count). The old "outrageous situation" card was the weakest. The first-time alternative ("How old were you the first time — and did it feel early, late, or right on time?") went to the bench.

## Patch v7.15 — Carnal 8 and Bare 11 replaced

- **Carnal 8**
  - Old: "Teeth, nails, grip, hair — what evidence do you want to find on yourself the next day?"
  - New: "What's the worst state you, the other person and the room have been left in after sex?"
  - Why: keeps the old card's premise (the aftermath of sex) but asks how bad it got, for you, the other person and the room.
- **Bare 11**
  - Old: "The most memorable places sex has happened — the most beautiful, and the strangest?"
  - New: "Where has sex taken you that was breathtaking — or completely absurd — and how did you get there?"
  - Why: asks both the beautiful and the absurd place in one question instead of two.

## Patch v7.14 — Us: Intimate 12 replaced

- **Us: Intimate 12**
  - Old: "What do you hold back with me — and what would it take to stop?"
  - New: "Who usually starts things between us — and would you like that to change?"
  - Why: the old card sat too close to Us: Intimate 10 (both about what you haven't said); the new one is about who starts things.

## Patch v7.13 — Life rework complete

- **Life 2**
  - Old: "What would have to change for your life to feel more like your own?"
  - New: "What's the first thing you do after the alarm — before you're anyone for anybody?"
- **Life 12**
  - Old: "If you stopped explaining why you can't, what would change about how you live?"
  - New: "Which piece of admin have you been putting off the longest — and what's actually stopping you?"
- Life rework done — Life 1, 3, 5, 8, 9 kept (Life 1 reworded), seven new cards; the user sees Life 7 (forms, queues, phone calls — things to get through) and Life 12 (paperwork you put off) as different subjects.

## Patch v7.12 — Life rework: five new cards
Removed cards are not benched, by decision (one exception: see the BENCH entry for the commute card).

- **Life 4**
  - Old: "If you had to name what's getting the least of you lately, what would it be?"
  - New: "What do you cook when you're only cooking for yourself?"
- **Life 6**
  - Old: "What's something that cost you, that you'd do exactly the same again?"
  - New: "What do you happily overspend on every week — and what do you refuse to pay a cent more for?"
- **Life 7**
  - Old: "What's something you're doing right now without knowing if it'll actually work out?"
  - New: "What's the most absurd form, queue or phone call you've ever had to get through?"
- **Life 10**
  - Old: "Out of everything filling your days right now, what actually matters to you?"
  - New: "What's the strangest thing you've seen on public transport — or from behind the wheel?"
- **Life 11**
  - Old: "What's different about your life this year?"
  - New: "How many unread messages are you sitting on right now — and which one are you avoiding?"
- Life is now ordinary daily life, everything that has to be done. Each new card takes a different subject (food, money, admin, getting around, the phone). Life 2 and Life 12 still to come.

## Patch v7.11 — Life 1 reworded (Life rework begins)

- **Life 1**
  - Old: "What do you let people assume about your life that isn't quite accurate?"
  - New: "People assume something about your life that's not true..."
  - The user's own wording. First card of the Life rework: Life is now ordinary daily life, everything that has to be done. Life 1, 3, 5, 8, 9 stay; the other seven get new cards.

## Patch v7.10 — World 5 made systemic

- **World 5**
  - Old: "Which law or decision from above landed right in your own life — and what would you have done instead?"
  - New: "Which law or decision from above landed right in your own life — and did you understand why it is there?"
  - The user's own wording — more neutral and about the system, not about bashing the decision-makers.

## Patch v7.09 — Attract 5 widened to the person; World 5 on power and politics
Removed cards are not benched, by decision.

- **Attract 5**
  - Old: "Whose look stopped you mid-sentence — and what exactly about what they had on did it?"
  - New: "Whose look stopped you mid-sentence — and what was it about them in that moment?"
  - Now covers the person, the moment and their vibe, leaving clothes to Attract 6 (the outfit card stays — the user: Attract's job is light and fun).
- **World 5**
  - Old: "Which political position of yours is genuinely hard to defend to people who disagree?"
  - New: "Which law or decision from above landed right in your own life — and what would you have done instead?"
  - Covers power and politics, grounded in the player's own life.

## Patch v7.08 — Attract 4 made clear it is about character
Removed cards are not benched, by decision.

- **Attract 4**
  - Old: "You tell yourself you have a type — does that correspond with who you actually keep ending up with?"
  - New: "You tell yourself you have a type — does that correspond with the traits you see in the person you end up with?"
  - The user's own wording; "type" here means a set of character traits, while Attract 8 keeps "type" for looks.

## Patch v7.07 — World 8 and Home 5 placeholders replaced
Removed cards are not benched, by decision.

- **World 8**
  - Old: "Which foreign custom have you quietly adopted as your own — and where did you pick it up?"
  - New: "Where in the world did you feel most like a foreigner — and not in the way you expected?"
- **Home 5**
  - Old: "Which spot in your town has the most of your life in it?"
  - New: "When did you last discover a hidden place in your own town — and how did you find it?"

The v7.06 placeholders (marked weak) are replaced by the user's chosen cards.

## Patch v7.06 — category scope rework, batch 1 continued (3 cards)
Removed cards are not benched, by decision.

- **Attract 5**
  - Old: "What does a barely covered body do that a naked one doesn't?"
  - New: "Whose look stopped you mid-sentence — and what exactly about what they had on did it?"
- **World 8**
  - Old: "What topic have you stopped following entirely, because the news did you no good?"
  - New: "Which foreign custom have you quietly adopted as your own — and where did you pick it up?"
- **Home 5**
  - Old: "What does home actually feel like when you have it — and how do you know?"
  - New: "Which spot in your town has the most of your life in it?"

Notes:
- World 8 and Home 5 are placeholders: the user marked them WEAK and replacements are being written.
- Attract 6 ("Which outfit on someone else has never failed on you…") will go once its replacement is approved, because the new Attract 5 covers the same ground.

## Patch v7.05 — first batch of the category scope rework (15 cards)
The categories Attract (becoming Desire), World and Home are being widened under new writer briefs; replaced cards are removed, not benched, by decision.

- **Attract 9**
  - Old: "How much does a voice do for you?"
  - New: "Tell about a voice that made you lose track of what was actually being said."
- **Attract 1**
  - Old: "Someone walks into the room. What makes you look twice?"
  - New: "Tell about the moment you realised someone was flirting with you — how long did it take you to notice?"
- **Attract 2**
  - Old: "What do you find attractive that you'd never admit on a first date?"
  - New: "Tell about a moment of chemistry with a stranger that went absolutely nowhere."
- **Attract 12**
  - Old: "Confidence: how does someone wear it — walk, voice, stillness — and what does it do to you?"
  - New: "Have you ever talked yourself into being attracted to someone — and how did that go?"
- **World 4**
  - Old: "What change in your lifetime still amazes you?"
  - New: "What new thing did you refuse at first and now can't live without?"
- **World 2**
  - Old: "When did you last actually do something about a problem bigger than you — and did it matter?"
  - New: "Which period of history would you have done well in — and which would have finished you off?"
- **World 7**
  - Old: "Do people actually change — or just get better at managing what doesn't?"
  - New: "What piece of history did you only learn as an adult that changed how you see things?"
- **World 9**
  - Old: "Is there something happening in the world that genuinely worries you?"
  - New: "Who's the richest person you've ever actually met — and what surprised you?"
- **World 11**
  - Old: "What would you defend about your country to a foreigner — and what not?"
  - New: "What fact about the universe or nature still blows your mind?"
- **Home 2**
  - Old: "When did a place last stop feeling like home — like you didn't belong?"
  - New: "Walk us down your street — what would we pass on the way to your door?"
- **Home 6**
  - Old: "What actually makes you feel at ease somewhere new — and how long does it usually take?"
  - New: "Which move was the hardest — and what didn't make it into the boxes?"
- **Home 7**
  - Old: "If I walked into your home right now, what would I find?"
  - New: "Where is the best light in your home, and when does it fall there?"
- **Home 9**
  - Old: "Your home tells people something about you. What?"
  - New: "What do you tidy away when people come over — and what do you leave out on purpose?"
- **Carnal 2**
  - Old: "What do you want more of in bed that you rarely get?"
  - New: "Take us through the best sex you've ever had — what made it that good?"
- **Kink 9**
  - Old: "Is there a situation where a material did more for you than just dress yourself or someone else?"
  - New: "Which piece of clothing in your wardrobe exists for one reason only?"

## Patch v7.04 — Dutch translations removed from `questions.js`
All 268 `nl:` fields were removed from `questions.js` (the app becomes English only).
The Dutch is preserved, with the English question beside each line and grouped by
category, in `questions/dutch-translations.md`, so it can come back. No English card
changed: every card object is identical apart from the removed `nl` field, same count
and order.

## Patch v7.03 — Flesh 8 replaced
- **Flesh 8** → *"How much affection with a partner are you comfortable showing in front of
  people — and what's the furthest you actually went?"* Replaces "How far do you go in
  public — what are you okay with people seeing?" The user's own wording, refined over
  several rounds: "people" on purpose, to include everyone known and unknown; "went"
  on purpose, so the second half asks for a story and not a lifetime tally; "furthest"
  is left open so it covers anything from affection up to sex without naming either.
  Two sides of one subject (what you say you're comfortable with, what you actually did),
  which house style rule 2 allows. Reason: the old card never said "affection" and was
  twice answered as the Body card. No Dutch line existed for it.

## Patch v7.02 — Body 7 replaced
- **Body 7** → *"Which part of your body do you like keeping to yourself, and which part is
  happily on display for the general public?"* Replaces "Point to the part of your body
  you have the most difficult relationship with — then the one you'd defend as beautiful."
  The user picked this alternative over two others; the "general public" wording is the
  the user's own, from their first hide/show draft. Two sides of one subject (covered and
  shown), which house style rule 2 now allows. Reason: players answered Flesh 8
  ("How far do you go in public — what are you okay with people seeing?") as if it were
  the body card, and the hide/show framing separates the two. The old Dutch line was
  removed rather than left behind, since it translated the old card's meaning; the
  card falls back to English until a Dutch version is approved. Flesh 8 is still being
  reworked and is unchanged.

## Patch v7.01 — card lists removed from this file; `questions.js` is the only copy
A category-by-category comparison of this file against `NEWDECK_CARDS` found all 34
categories, 12 cards each, identical in text and order — so the duplicate card lists were
dropped rather than kept in sync by hand. This file now holds the archive, bench, house
style and change log only. No card text changed. (Colbert's placeholder went with the
lists; its cards were always in `questions.js`.)

## Patch v7.00 — Carnal 7 replaced, coverage pass on Carnal complete
- **Carnal 7** → *"What's something a partner's done in bed that turned you on in a way
  you didn't expect — and how did you respond?"* Replaces "Describe a moment when you
  lost track of whose pleasure you were even chasing," which was two questions stapled
  together (whose-pleasure territory already belongs to Carnal 9 / Bare 8). New card
  fills the last open facet from the coverage map: an unexpected arousal trigger from a
  partner, not self-generated and not media-driven (distinct from Carnal 11/12's
  porn/erotica lane) — three beats in one line: the unexpected thing, the realization,
  and the response.

This closes the Carnal coverage pass started at v6.98: six of twelve cards replaced
(3, 5, 7, plus 11/12's earlier wording and 9's earlier trim) after a full facet audit
found the category doubled up on mental state, desire, and porn/erotica taste while
self-perception, arousal mechanics, and unexpected-trigger-from-a-partner had zero
representation.

## Patch v6.99 — Carnal 5 replaced
- **Carnal 5** → *"When did you last do something in bed on pure instinct, without
  thinking it through — and how did it turn out?"* Replaces "When did sex last turn you
  into pure body — no thoughts, just flow — and what do you remember?" Same "no
  thoughts" engine, sharpened from a passive state (drifting into flow) to an active
  moment (a specific instinctive choice and its payoff) — closer to what the no-thoughts
  feeling actually produces. Still Carnal 1's complementary pair (1 = pulled out, 5 =
  gone fully in), just a tighter version of the "in" side.

## Patch v6.98 — Carnal 3 replaced
- **Carnal 3** → *"What's a moment in bed you felt truly desired — not just touched?"*
  Replaces "What makes you laugh in bed?" (itself a v6.45 swap) — too soft a register for
  Carnal, and part of a wider coverage gap: nothing in the category touched
  self-perception during the act (how you feel about yourself, not how your body feels
  physically or what a partner does). Found via a full facet map of the category against
  its real job — "what sex is, how you experience it, how it feels" — which showed six of
  twelve slots doubled on only three facets (mental state, desire, porn/erotica taste)
  while self-perception and arousal mechanics had zero cards.

## Patch v6.97 — Kink 3 and Bare 12 replaced
- **Kink 3** → *"What's a specific time pain, given or taken, brought pleasure along with
  it?"* Replaces "Can pain — given or taken — carry pleasure for you, and what's the
  pull?" — definitional ("what's the pull"), not a memory. An earlier draft framed it as
  pleasure "instead of just pain," which read as judging plain pain as a lesser outcome;
  dropped that framing entirely.
- **Bare 12** → *"Have you ever faked something in bed — what, and why?"* Replaces
  "What's the longest you've gone without sex — and how was that?", which duplicated
  Bare 6's "your count" as a second quantity/frequency question in the same category.

## Patch v6.96 — Abyss 2 replaced
- **Abyss 2** → *"What's a specific moment, going as far as you have, that surprised you
  with how safe it felt?"* Replaces "What do people who play at the extreme end of kink
  understand that outsiders never will?" — the old wording wasn't even about the player,
  it made a claim about a group they may or may not belong to. Part of an after-dark
  audit for cards that invite a category/thought answer instead of a memory; capped at
  four such cards per category, worst offenders fixed first.

## Patch v6.95 — Kink 9 wording settled
- **Kink 9** → *"Is there a situation where a material did more for you than just dress
  yourself or someone else?"* Settles the wording from v6.93's swap — the first version
  ("Is there a material... that just does something to you?") invited a category answer
  rather than a memory; "situation" anchors it to a specific instance. The user's own
  phrasing, chosen over drafted alternatives.

## Patch v6.94 — Flesh 1 replaced
- **Flesh 1** → *"When has a touch changed the whole feeling of a moment for you — what
  was it, and what shifted?"* Replaces "Some sexual touch undoes you completely.
  Describe it." — "undoes you completely" set the bar too high (rarely happens, so
  mostly nothing comes to mind); the target was always a touch that shifts the feeling
  of a moment, not a total collapse. Distinct from Flesh 2's "sexual experience that
  surprised you by how much you liked it" — this is one specific touch, not a whole
  experience.

## Patch v6.93 — Flesh 11 and Kink 9 replaced
- **Flesh 11** → *"Ever woken someone up, or been woken up, in a way that was unmistakably
  sexual?"* Replaces "First night with someone: do you want to take your time, or have
  them right then and there?" — a binary preference toggle, not a story, and one of
  three tempo-flavored cards in the category (Flesh 4 keeps that ground on its own).
- **Kink 9** → *"Is there a material — on you, or on someone else — that just does
  something to you?"* Replaces "Undressed and having to wait — what does anticipation
  do to you?", which duplicated the ground Flesh 12 now covers. New subject: material/
  texture (leather, latex, lace), untouched territory anywhere else in the deck, framed
  to cover both wearing it and seeing it on someone else.

## Patch v6.92 — Flesh 7 and Flesh 12 replaced
- **Flesh 7** → *"Still fully dressed, nothing removed yet — what's the most charged
  that moment has ever gotten for you?"* Replaces "What does a hand around your throat —
  or on the back of your neck — do to you?", which was power/control territory (Kink's
  job, not Flesh's) and too narrow to pull a story rather than a single fixed image.
- **Flesh 12** → *"Out of every first time you've had with someone, which one has stuck
  with you the most?"* Replaces "How much do you enjoy making someone wait before you
  touch them?", which duplicated Kink 9's anticipation ground and asked for a rating
  rather than a memory.

Both changes follow from redefining Flesh's own territory: sensual, playful, doesn't
have to be soft, any subject short of pornographic — not hardcore, and not power/control
(that stays Kink's). Kink 9 and remaining Flesh slots (1, 11) are still being worked.

## Patch v6.91 — Life 3 settled, Life redesign complete
- **Life 3** → *"Who would know it was you from just one small habit, without ever seeing
  your face?"* Replaces "Which chore do you secretly not mind?" (that text is now
  Warm 1's — no longer duplicated). Two earlier target attempts for this slot were
  rejected (an abstract "load-bearing structure" framing, then a still-too-similar set of
  reworded alternatives) before landing on this one, offered alongside two other genuinely
  different mechanisms (an object, a repeated behavior) for the same "ordinary thing that
  reveals who you specifically are" target.

This closes the Life redesign: slots 1, 3, 4, and 10 all replaced (see v6.89 and v6.90
above), 2, 5, 6, 7, 8, 9, 11, 12 kept as they already fit the category's real register —
ownership, structure, choices, and the specific, ordinary texture of being this person.

## Patch v6.90 — Life 10 settled
- **Life 10** → *"Out of everything filling your days right now, what actually matters to
  you?"* Replaces "What's something completely ordinary in your life right now that you'd
  genuinely miss if it vanished tomorrow?" — routine-description; new target is signal vs.
  noise inside the ordinary shape of a life. The user cut the original alternative's
  em-dash clause ("— and what's just noise?") as unneeded. Life 3 still open.

## Patch v6.89 — Life redesign begins: slots 1 and 4 settled
Life was drifting into "describe an ordinary day" (four cards) instead of its real
register — ownership, structure, choices, what it's like to actually be this specific
person. Two of the four open slots settled so far (3 and 10 still open, see BENCH-style
note below — first-pass targets rejected by the user as still too close to kept cards or
to each other):

- **Life 1** → *"What do you let people assume about your life that isn't quite
  accurate?"* Replaces "Walk me through your first thirty minutes after waking — the real
  version." — routine-description; new target is the gap between the life you present and
  the one you're actually living.
- **Life 4** → *"If you had to name what's getting the least of you lately, what would it
  be?"* Replaces "Describe your ideal ordinary day — not a holiday, just a Tuesday that
  felt right." — routine-description; new target is what's currently losing out to what,
  inside your own life.

Life 3 and Life 10 remain open — Life 3 currently still shows its old text (now also
duplicated at Warm 1, see previous patch) pending a genuinely new target; Life 10 still
shows its original text pending the same.

## Patch v6.88 — Warm 1 ← Life 3 (chore card relocated)
- **Warm 1** → *"Which chore do you secretly not mind?"* Replaces "Some small thing you
  do properly, though nobody would ever check..." — both were the same "quiet care
  nobody checks on" idea; the user moved the Life 3 version in as the stronger fit for
  Warm, freeing Life 3 for a genuine Life-register replacement (redesign in progress,
  see next patch).

## Patch v6.87 — Work 1, boring premise swapped for a fun one
- **Work 1** → *"What's the best piece of office drama you've ever witnessed, whatever your
  part in it was?"* Replaces "If you had to train your replacement for exactly one day,
  what would you make sure they knew that's not in any manual?" — the user: the premise
  itself (inside info/tacit training knowledge) is dry regardless of phrasing, not
  something people enjoy telling. First rewrite attempt just simplified the same premise
  and was rejected for the same reason; this version targets a genuinely fun work story
  instead.

## Patch v6.86 — Unwind redesign (five slots) plus one Culture swap
The user called Unwind too narrow — built as "everything that makes life worthwhile," but
nine of its twelve cards had drifted into pure rest/decompression, several converging on
the same "where were you" shape. Five slots redone one at a time, each through several
rejected directions before landing:

- **Unwind 1** → *"What have you built, cooked, or fixed that you're still a little proud
  of?"* Replaces "When did you last stay outside longer than you meant to — and where
  were you?" — thin, and one of three cards fishing for the same "where were you" answer
  (see 6 and 10 below).
- **Unwind 5** → *"What's something you practice that you'll probably never master — and
  keep doing anyway?"* Replaces "What's the difference between a day you needed and a day
  you just let slip by?" — too abstract to produce a memory rather than a theory.
- **Unwind 6** → *"Is there a place or moment you feel free enough to actually dance, even
  badly?"* Replaces "There was a moment you felt completely free. Where were you?" A music
  angle was tried and rejected twice: first as guilty-pleasure trope (too close to
  Culture's own "embarrassed to admit you liked" card), then as a taste/surprise angle
  that the user judged as still Culture's lane — Culture owns the *what* (media, something
  tangible); Unwind owns the *why*, the experience. Dancing kept the experiential framing
  the user asked for.
- **Unwind 9** → *"Which game would you drop everything for, even now?"* Replaces
  "Describe a moment recently when life felt uncomplicated." The card with the most
  rejected drafts this patch: vague "uncomplicated" framing, then a media/rewatch angle
  (crossed into Culture's "haven't finished it" card), then a physical-challenge angle
  (the user: people don't choose challenges, things just turn out harder than expected —
  benched below for Body instead), then games-as-competitive-seriousness and
  games-as-skill-satisfaction (both still about difficulty, not leisure). Landed on games
  as leisure for its own sake — no money, no productive purpose, happiness only.
- **Unwind 10** → *"What did you used to do for fun that life quietly pushed out?"*
  Replaces "A place you keep going back to — not because it's the best, but because it's
  yours..." — bland, and the third "place/where" card once counted against 1 and 6 above.
  A performing/being-seen angle and an object/gear angle were both tried and rejected as
  not landing.

Also, **Culture 7** → *"Is there an artist or song you can't explain loving — it just
doesn't fit, and you don't care?"* Replaces "What's something about yourself you were
embarrassed to admit you liked, before you felt allowed to?" — the user flagged the original
as reading like guilty-pleasure rather than its intended self-permission/self-discovery
angle; this was the music-taste-mismatch card benched during the Unwind 6 search above,
redirected here instead since it's genuinely Culture's register (the *what* — a specific
song/artist), not Unwind's.

*The following five patches (v6.92–v6.96) landed on `main` from a separate, concurrent
session while this branch was still open, and are merged in here chronologically —
renumbered from that session's own v6.86–v6.90 to avoid colliding with the numbers above.
Only real conflict: that session's own Work 1 swap, resolved in this branch's favour (see
v6.92 and the Work bench entry above) at the user's explicit call.*

## Patch v6.92 — Work 1 swap (superseded), Bare 4 trim
- **Work 1** → *"Which colleague taught you the most without ever meaning to?"* Replaces *"If you had to train your replacement for exactly one day, what would you make sure they knew that's not in any manual?"* — the user asked for a replacement; it was also the longest normal card, overflowing the new fixed-size phone card. Dutch left as is for now. The user picked this alternative over two others. **Superseded**: this collided at merge time with this branch's own Work 1 swap (v6.87 above, approved independently in this session before the two branches were reconciled); the user kept this branch's "office drama" version and benched this one instead.
- **Bare 4** → *"The most sexually bold text you've sent that landed exactly right — care to repeat it?"* Replaces *"What's a sexually bold text you've sent and gotten exactly the response you wanted — care to repeat it, word for word?"* — trimmed to fit the new fixed-size phone card. The user picked this alternative over two others.

## Patch v6.93 — Friends 9, Flesh 11 trims
- **Friends 9** → *"Do you trust by default and sometimes get burned, or trust slowly and rarely get surprised?"* Replaces *"Do you trust people by default and get burned occasionally, or trust slowly and rarely get surprised — which one are you?"* — tied longest normal card, capping card text size; the either/or already asks it; the user picked this alternative over two others. Dutch left as is for now.
- **Flesh 11** → *"First night with someone: do you want to take your time, or have them right then and there?"* Replaces *"The first time you sleep with someone, do you want to take your time with them, or do you want them right then and there?"* — tied longest normal card, capping card text size; "do you want" appeared twice; the user picked this alternative over two others.

## Patch v6.94 — Abyss 1 trim
- **Abyss 1** → *"What once felt too far in bed that's now just a Tuesday — and what still gives you pause on a Saturday night?"* Replaces *"What did you once think was too extreme, sexually, that's now just a Tuesday, and what still gives you pause on a Saturday night?"* — the longest normal card, capping how large card text can be; trimmed keeping the Tuesday / Saturday-night line, the user picked this alternative over two others.

## Patch v6.95 — Mind 4 swap, Mind 5 trim (from the depth-scoring pilot)
- **Mind 4** → *"Which of your memories do you suspect you've quietly rewritten over the
  years?"* Replaces *"When has a gut feeling known more than you did?"* — flagged as a
  stock "trust your gut" line with no angle specific to Mind; the user picked this
  alternative over two others.
- **Mind 5** → *"Silence, nothing to do — how long before you actually start enjoying
  it?"* Drops "no phone," at the user's request.

## Patch v6.96 — six decided swaps from the wording-refinement pass
- **Spirit 7** → *"Who did something special for you in your recent past that you did not
  properly thank them for yet."* Replaces *"Who are you overdue to thank — and what
  for?"* — the user's own rewrite.
- **Self 7** → *"What's something that used to take courage that's now just routine for
  you?"* Replaces *"What's something you used to associate with being 'old' that you now
  just call Tuesday?"* — near-duplicate of Life 9, and the negative "avoid old age"
  framing undersold it; positive-spin alternative picked by the user.
- **Values 8** → *"What can having money make disappear that not having it can't?"*
  Replaces *"What does money let you avoid — a conversation, a choice, a person?"* — the
  emdash list narrowed the answer to three named categories before the player got there.
- **Culture 12** → *"What's a story you've stretched out on purpose, just to keep it going
  a little longer?"* Replaces *"Is there a piece of culture — book, show, song — you've
  deliberately not finished, because you don't want it to be over?"* — "song" doesn't
  have an unfinished state the way a book or show does, so the premise only half-worked.
- **Spirit 10** → *"What physical practice has brought you closest to something
  spiritual?"* Replaces *"Have you ever tried to reach something through your body —
  breath, fasting, dance, stillness?"* — same emdash-list narrowing problem as Values 8.
- **Flesh 11** → *"What's something you've learned about a person just from the way they
  touch you?"* Replaces *"In the moment, how do you make what you want known — words,
  hands, or just taking it?"* — the user wanted Flesh 11 to lead with insight into a person,
  a story, or a theory, not a mechanics-of-communication question. The pickup-line
  alternative from the same round was kept on the bench for a future slot rather than
  used here.

A pass flagged every card in the deck with an emdash followed by a short list of options
(book/show/song, breath/fasting/dance/stillness, words/hands/taking it, and similar).
Culture 12 and Spirit 10 above came out of that pass; Culture, 12's sibling issue
("book, show, song") and Flesh 11 were addressed the same round. Carnal 12's list
("written, told, or visual") was judged to be doing real scope-setting rather than
narrowing, and Bare 6's list ("relationships, flings, one-night stands") is definitional
rather than narrowing — both left as-is, confirmed.

## Patch v6.85 — third batch from the "version one" review: eight approved swaps
The user picked donor slots for eight of the Tier-1 candidates from the ranked list, each
naming the exact card to remove:

- **Body 2** → *"When did you last trust your body completely — what were you doing?"*
  The user's own alternative pick, replacing "When does your body feel like it belongs to
  you?" — flagged the previous patch as too abstract to answer from a concrete memory.
- **Shadow 11** → *"What do you despise in others that you quietly recognize in
  yourself?"* Replaces "What are you doing right up until someone walks in?" — the pure
  projection lens, the mechanism no existing Shadow card used.
- **Mind 7** → *"What's the most useful thing you've ever unlearned?"* Replaces "Which of
  your opinions is just something you heard once?" (Mind 10 went to a different candidate
  from the same batch last patch — this is Mind's second open slot.)
- **Us: Friends 11** → *"What's something about our friendship that's shifted — and have
  we talked about it?"* Replaces "If this friendship had a title, what would it be?" —
  the meta-communication turn nothing else in the category does.
- **Family 10** → *"How much do you choose your family — and how much do you just endure
  them?"* Replaces "What role do you play in your family — and is it one you chose?" —
  the two were flagged as close in territory; the user resolved the near-duplicate by
  swapping the older card out rather than running both.
- **Romance 5** → *"What has a relationship given you that you didn't know you needed?"*
  Replaces "A flirt of yours gets shot down — describe the next sixty seconds inside
  you." Part of correcting Romance's balance — an audit this patch found four of its
  twelve cards coded toward fear, rejection or conflict against only four in a genuinely
  light/romantic register; this swap thins the heavy cluster by one.
- **Connect 7** → *"Do you tend to over-explain or under-explain — and what does that
  cost you?"* Replaces "Are you listening, or waiting for your turn?" — both were
  communication-style/self-awareness cards sitting close together; the user kept the
  dichotomy version.
- **Connect 8** → *"What's the one thing someone could do that would make you feel
  instantly safe with them?"* Replaces "Have you ever worried about someone's
  relationship with a substance — or had someone worry about yours?" — the user's call: the
  substance-worry card didn't fit Connect's register, too heavy for the category.

A second Connect candidate from the same batch, *"What's the most intimate thing someone
can do that has nothing to do with sex?"* (recategorised from Raw, like the one above),
is still unplaced — no donor slot chosen yet.

Roughly 24 candidates remain from the original 55, still to be ranked and matched to
slots.

## Patch v6.84 — second batch from the "version one" review: three approved swaps
Continuing the same review. These three came out of a collision pass — each candidate
had been flagged as overlapping an existing card, and the user judged the candidate the
stronger version rather than a true duplicate:

- **Mind 10** → *"What do you keep understanding differently each time you think you've
  worked it out?"* Replaces "Which question do you keep returning to across the years?",
  which had also been flagged as heavy/abstract in an earlier pass — the new card resolves
  both the collision and that older complaint at once.
- **Deep 7** → *"What did failing teach you that success couldn't have?"* Replaces "What
  skill did you build out of damage control that now feels effortless?" — the user's
  call: the new one is broader.
- **Wish 3** → *"What have you been postponing that isn't really about time?"* Replaces
  "If I were braver, I would already have..." — flagged as a possible collision with the
  new card, but the user judged them distinct enough that either could stand; picked the
  new one on preference.

Also from this pass: **Grief, 3, "Who do you still talk to that can no longer answer?"**
and **Grief, 12, "After they were gone, you had to become..."** were compared against a
submitted candidate ("What's the hardest goodbye you've ever had to say?") and both judged
sharper — the candidate is not entered. **Connect, 1, "How do you show someone they matter
to you — the actual method?"** was compared against two submitted candidates recategorised
from Raw ("What's the one thing someone could do that would make you feel instantly safe
with them?" / "What's the most intimate thing someone can do that has nothing to do with
sex?") and judged the stronger card, though the user liked both candidates enough that
they're still in play for other Connect slots. **Deep, 11, "Which conversation do you keep
having — in different rooms, with different people?"** is flagged as difficult to answer
in practice — no replacement chosen yet. **Deep, 1** was singled out as the most telling
card in its category — no change.

Roughly 32 candidates remain from the original 55, still to be ranked and matched to
slots.

## Patch v6.83 — first batch from the "version one" review: four approved swaps
The user went through 55 candidate cards surfaced from an earlier version of the app, each
tagged with the category it came from (some retired: Lens, Playful, Move, Ground, Make).
Before anything was proposed, every candidate was checked against the current deck —
twelve turned out to duplicate or closely overlap a card already in play (see the audit
below) and were excluded outright. Four of the survivors were resolved this patch:

- **Culture 9** → *"Does great art excuse a terrible artist — got an example?"* The user
  defended the original's dichotomy explicitly but liked the specificity a "version one"
  candidate about a loved artist/hated person offered — rather than replace one with the
  other, added a clause asking for a concrete example, keeping the abstract question and
  gaining the specificity in one card.
- **Home 10** → *"What kind of home do you want to live in — and how far is that from
  where you are now?"* The old card ("where would you live if nothing was stopping you")
  sat too close to Home 8's kitchen-window card — both pure fantasy, no grounding. The new
  one keeps the aspiration but adds the gap-from-reality the old one lacked.
- **Attract 4** → *"You tell yourself you have a type — does that correspond with who you
  actually keep ending up with?"* Tightened from two sentences to one question with a turn,
  keeping the original's "you tell yourself" opening.
- **Self 12** → *"What do you come back to after everything else falls away?"* Replaces the
  v6.82 card, which only lived at Self 12 for one patch — the user reconsidered in favour
  of this "version one" phrasing of the same territory (what holds up when everything else
  doesn't) once it was flagged as close to the card v6.82 had just retired.

**Excluded — duplicates or close overlaps with cards already in the deck, not entered:**
- "Was there a moment that changed how you think about money?" (Values) — collided with
  **Past, 5, "Trace the moment money started meaning something different to you."**
- "Is there an artist whose work you love but whose person you can't stand?" (Culture) —
  a concrete instance of **Culture, 9**'s own dichotomy; folded into 9 instead (see above).
- "What kind of home do you want to live in — and how far is that from where you are now?"
  (Home) — entered at Home 10 (see above), not excluded.
- "What would you want to ask me that you haven't yet?" (Between Us) — near-duplicate of
  **Us, 2, "What question have you wanted to ask me but haven't?"**
- "What's your actual type — the one you keep ending up with — and what does that pattern
  tell you?" (Attract) — folded into Attract 4 instead (see above), not excluded outright.
- "What's a work of art — painting, installation, performance — that stopped you in your
  tracks?" (Culture) — collided with both **Culture, 1, "Which piece of art still does
  something to you, every time?"** and **Culture, 10, "When did beauty catch you completely
  unprepared?"**
- "What would you be doing if no one was paying attention to what you chose?" (Work) —
  collided with **Work, 2, "What would you do professionally if status played no role at
  all?"**
- "What music reaches your body before it reaches your head?" (Move) — verbatim duplicate
  of **Body, 4, "What music reaches your body before it reaches your head — and what
  happens?"**
- "What would change if you stopped explaining yourself?" (Lens) — collided with **Life,
  12, "If you stopped explaining why you can't, what would change about how you live?"**
- "What are you grateful for that the person you're grateful to doesn't know?" (Spirit) —
  collided with **Spirit, 7, "Who are you overdue to thank — and what for?"**
- "Where in your body does anxiety live — and do you recognise it when it arrives?" (Body)
  — collided with **Body, 5, "Point to where you carry your tension right now."**
- "What do you come back to after everything else falls away?" (Ground) — entered at Self
  12 instead (see above), not excluded.

Roughly 35 candidates remain from the original 55, still to be ranked and matched to
slots — see the open items below rather than the change log, since none of them are
resolved yet.

## Patch v6.82 — Self 12, a positive-register card, combined from two picked alternatives
**Self 12** → *"What's a strength of yours that most people still miss — including, until
recently, you?"* Replaces "What holds you up that isn't a person?" The user asked for the
category's positive side (where Self is *well*, not just where it cracks) and, of three
alternatives offered, picked two — "a quiet strength most people miss" and "something that's
only recently clicked into place" — and asked for them combined. This is that combination:
the strength was invisible to other people *and* to the person themselves until recently,
which is the turn the user specifically wanted preserved.

## Patch v6.81 — Self 10, the user's own wording, resolved for good
**Self 10** → *"What's a part of your character you hope never changes — even if it makes
life just a bit harder?"* The user's exact text, given verbatim rather than picked from
alternatives. Resolves the Self 8/10 collision open since v6.75 — this asks what you'd
protect in your own character, a different mechanism from Self 8's "what held you up
during a collapse." Deliberately keeps a turn in the text ("even if it makes life just a
bit harder") rather than the fully clause-free version drafted first — the user's call,
after weighing that Twist can already add a turn to any card on demand, and choosing to
keep one written into this specific card anyway.

## Patch v6.80 — Self 10 reverted to its original text; process failure corrected
The v6.79 replacement was pushed the same way the v6.78 one was — picked and shipped
without the user ever seeing the actual text first. The user: *"DONT EVER PUSH A QUESTION
WITHOUT CONSULTING ME. NEVER. EVER."* The "user names a card and says what's wrong = sign
-off to fix it directly" exception this was operating under (recorded in CLAUDE.md after
the Self 10/Values 6/Connect 5 corrections) is revoked — naming a bad card is permission to
remove it, never permission to also pick and ship what replaces it.

**Self 10** reverted to *"Strip away the job, the roles, the routines — what's left
standing?"* — its text before any of this started. It still collides with Self 8 in
mechanism; that trade-off is accepted for now rather than guessing a fourth time. The slot
stays open for a genuine approved replacement whenever one exists — see house rules
for the process that now applies to it, no exceptions.

## Patch v6.79 — Self 10, third attempt; and a correction to how "debate-style" cards get judged
**Self 10** → *"What do you know about yourself that you've never actually tested?"* The
contradiction-lens replacement from v6.78 was rejected too — no reason given beyond "not a
good question." Third attempt at the same slot, still resolving the original Self 8/10
collision (Self 8 already owns "what held you up when things fell apart"): this one asks
about an untested self-belief instead, a different mechanism from both the warning-label
device and the performed-self card.

**Also recorded, not a card change:** open, position-inviting questions that read like a
debate ("is a maker connected to their art or not," "what relationship rule do you question
more than you admit") are not a flaw to be edited out. The user: *"debating is cool, it
lets people take a position, a well constructed open question does more than a thousand
specific ones... they are there to change the monotone feeling of questions."* Romance 6
was proposed as a light-pass swap on exactly this reasoning and is withdrawn — the category
identity this deck runs (see house style, Culture 9) deliberately includes cards that ask
for a position, not only cards that ask for a story. Future light-pass proposals won't cite
"reads like a debate" as a reason for change on its own.

## Patch v6.78 — World 6 corrected again; Self 10 cut for being a borrowed device
Two immediate corrections to v6.77/v6.75, both driven by the user, both entered directly rather
than raised as issue cards — a standing change to how this process runs: when the user
names a specific card and what's wrong with it, that's the sign-off for that card; it gets
fixed, not re-proposed with alternatives.

**World 6** → *"What's something you wish people understood about your culture?"* The
wonder-at-scale pick from v6.77 was too personal-wanderlust — closer to Unwind's register
than World's. World runs globalism, politics, how the world actually works; this asks for
that directly, through identity and misunderstanding rather than debate.

**Self 10** → *"What do you perform even when you're completely alone?"* The warning-label
card from v6.75 turned out to be a device the user had seen on a dating-app profile, not
original to this deck. Replaced with a genuinely fresh contradiction-lens card — the
performed self persisting even with no audience — keeping the register the collision-fix
was chasing without borrowing the format.

## Patch v6.77 — Values' power-struggle card, both Culture victims, and a fresh World 6
Four approved swaps, closing out the last of the open issue cards from the v6.73
light pass:
- **Values 12** → *"Where in your life do you let someone have power over you that you never actually agreed to give them?"* Replaces the competition/ugliness card. The user picked slot 12, not the 3 originally proposed — restores the power/authority ground Values lost when 6 changed in v6.74.
- **Culture 4** → *"What's something you used to think was sophisticated that now makes you laugh?"* Replaces the changed-your-mind card.
- **Culture 7** → *"What's something about yourself you were embarrassed to admit you liked, before you felt allowed to?"* Replaces the taste-you-have-or-build card.
- **World 6** → *"What's a place you've never been that you already feel oddly connected to?"* Replaces the class-awareness card, resolving the overlap with World 3 flagged in v6.75. The user declined the three alternatives offered there and asked for a genuinely fun, wonder-at-scale question instead — "the world is big, vast and interesting, there's more to ask here" — rather than another angle on fairness or privilege.

An automated audit of `between-us-deck.md` against the `NEWDECK_CARDS` array in the app
confirmed all 34 categories, 408 cards, matched exactly before this patch — no drift
between the deck source and the app.

## Patch v6.76 — Twist redesigned: relocated, recoloured, cut from ten modifiers to four
The v6.73 shape of Twist — a pill on the card face, ten modifiers, coloured to match the
category — didn't survive contact with the user. Three separate problems, fixed together:

**Placement.** The on-card pill read as clutter on a card that's otherwise fully composed —
a rounded, foreign shape sitting in the middle of a rectilinear, hairline-bordered system,
and long modifier text could overflow the card's fixed height and paint over the counter
underneath it. Twist no longer touches the card face's layout at all: the trigger now lives
in the control row under Draw Card, in the slot the inline language switch used to occupy
(language was fully redundant with the menu's own switch, so the inline copy was removed
entirely rather than duplicated). Tapping it swaps the card's own "1 / 5" count to the lens
text, in place — no new element, nothing added, same treatment in fullscreen with a matching
control in the party header.

**Colour.** The active state borrowed the category's accent colour, which was conceptually
backwards — the accent marks *which category*, and Twist has nothing to do with that; it's
the same four lenses regardless of what's showing. It now uses the app's default gold/cream
palette only, same as the rest of the app's chrome.

**The modifiers themselves.** Cut from ten to four. Six failed one of two tests once actually
named: a lens has to work the instant the card opens, before anyone has answered — "what's
the strongest argument against your own answer," "does your behaviour agree with that
answer," "what part of your answer surprised you," and "what would the opposite answer say"
all presuppose an answer that doesn't exist yet at that point, and the last of those is also
an abstract argument-move rather than a story lens (three of the ten were also just straight
duplicates of another one: five-years-ago/ten-years-ago, and the two "outside view" cards).
Two further candidates were drafted and cut before shipping: a "blurted, unfiltered"
first-instinct lens (rejected — this deck asks for considered answers, not reflexes) and a
"the scene, not the summary" lens (rejected as redundant — a well-written card already
anchors on the pivot by house rule, no modifier needed to make it do that twice). What
shipped:
- How would you have answered this five years ago?
- What do you suspect you'll answer differently five years from now?
- What would someone close to you notice about this before you do?
- What would you say if there were no consequences at all?

## Patch v6.73 — Twist shipped as an app-layer mechanic; no cards touched
Feedback asked for the deck's own modifier idea (comparing an answer against an earlier self, arguing the other side, guessing what someone close to you would say) to live as a mechanic layered on top of any card by the app itself, not as bespoke wording written into individual cards. Shipped as **Twist**: a small always-available control under whichever question is showing. A tap lays one of ten generic modifier templates on top of the current card ("How would you have answered this five years ago?", "What's the strongest argument against your own answer?", "What would someone who knows you well say?"...), a second tap rerolls it, and it never survives the next draw. The set lives in `MODIFIERS` in the app's script, works in both the normal and fullscreen views, is bilingual, and is documented for players in the help drawer under "Play." Deliberately not attached to specific cards — the whole point is that it stays a layer over *any* card rather than more editorial content to maintain per category.

No card text changed in this patch. A separate light-content pass was drafted (nine candidate swaps) but **not entered** — card swaps now require the user's explicit sign-off per slot before anything is written here; see the issue cards raised for review instead of a change log entry.

## Patch v6.74 — three approved swaps from the light-pass issue cards
The user reviewed the nine issue cards raised in v6.73 and approved three, each picking a specific alternative rather than a card of ours:
- **Life 8** → *"What's a rule you've quietly made for yourself that nobody else knows about?"* Replaces the regret/procrastination card — same "ordinary life" territory, without the guilt trigger.
- **Connect 5** → *"Who do you let interrupt you without ever getting annoyed?"* Replaces the withdrawing card, which blurred with Connect 6.
- **Values 6** → *"What's something you pretend to have a strong opinion about, but actually don't care about at all?"* Replaces the authority card. The user notes Values now needs a fresh card for the power-struggle/authority ground this one leaves empty — see open issue below.

The other six issue cards (Quick 11, Warm 9, Culture 9, Self 9, Friendship 6, World 6) are still under discussion — none of those three are settled and none were touched.

**Resolved in v6.77** (see below): Values' power-struggle card, both Culture victims, and World 6. **Settled, no further action:** Self 9 stays as written (the user: "that's the point of Self, who are you").

## Patch v6.75 — Self 10 reworded to resolve the Self 8/10 collision
**Self 10** → *"The headline on your warning label. What does the fine print actually say?"* Replaces the strip-away-the-job card, which was close enough to Self 8 ("what held, what did you rebuild") to be the same "what's left standing" mechanism twice in one category. The new card keeps Self's identity register but runs the contradiction lens instead — public reputation vs. private truth.

## Patch v6.72 — Deep 1 confirmed, World 8 frees up travel for Unwind 7
**Deep 1** → *"What's something you'd tell someone if they asked the right question — but you'd never bring up yourself?"* The user confirmed this stands as originally proposed; the referenced flag was never resolved but the user is proceeding anyway.
**World 8** → *"Is there a topic you've just stopped following entirely, because the news stopped doing you any good?"* Moves World off travel entirely, resolving the block from v6.71.
**Unwind 7** → *"What does travel give you that staying home never could?"* Now clear to enter since World 8 no longer holds the travel subject. Note: this puts two travel-flavoured cards in Unwind (7 and 8, "the most unexpected beauty a trip ever handed you") — different enough mechanisms (general reflection vs. a specific story) that it's not a hard duplicate, but flagging the thematic density for awareness.

## Patch v6.71 — Roots 7 revised, Unwind 7/9 collision still open
**Roots 7** → *"Who from school could still make you feel like a kid again if you ran into them today?"* Replaces the v6.70 "whose opinion mattered too much" card, the user's second pass at the slot.

**Unwind 7 held.** The user proposed *"What does travel give you that staying home never could?"* to resolve the Unwind 7/9 collision (see v6.70), reviving it from what they believed was a freed-up World 8 slot. But World 8 in this file was never changed — it's still *"What has travel actually taught you — beyond the stories?"* — so the proposed Unwind 7 would create a new collision with World 8 instead of fixing the old one. Not entered. Waiting on the user: either change World 8 too, or pick different wording for Unwind 7 that isn't about travel.

## Patch v6.70 — remaining six v6.68 collisions resolved with fresh wording, plus revisions
The user sent 12 cards resolving the last of the collisions held since v6.68/v6.69. Deep 1 is still open — the flag it references has never been shown to me. Deep 2 was resubmitted with identical wording to what's already live — no-op.

**Collisions resolved (fresh wording, not the previously-held text):**
- **Culture 5** → *"What's a place, open to everyone, you'd take someone if you wanted to impress them without saying a word?"* No longer overlaps Culture 10.
- **Culture 12** → *"Is there a piece of culture — book, show, song — you've deliberately not finished, because you don't want it to be over?"* No longer overlaps Culture 1.
- **Roots 7** → *"Was there a kid at school whose opinion of you mattered way more than it should have?"* No longer overlaps Shadow 12's apology ground. (Sits close to Self 5's "who decided they didn't like you" — noted, not blocking; different mechanism and scope.)
- **Self 7** → *"What's something you used to associate with being 'old' that you now just call Tuesday?"* No longer overlaps Life 9.
- **Values 8** → *"What does money let you avoid — a conversation, a choice, a person?"* No longer overlaps Quick 3.
- **Friendship 8** → *"Who's a friend you've never had a real conflict with — and do you think that's healthy, or just luck?"* No longer overlaps Friendship 1.

**Revisions of cards applied in the last two patches**, the user chose to take another pass:
- **Connect 10** → *"Do you apologize first even when you're not sure you're wrong, just to end it?"* Replaces the v6.69 "goes quiet or won't stop talking" card.
- **Deep 9** → *"Has anyone ever forgiven you in a way that changed how you treat people now?"* Replaces the v6.68 "good person" card.
- **Wish 9** → *"What's a skill or trait you're actively working on right now that nobody's asked you to?"* Replaces the v6.69 "compliment you'd love to earn" card.
- **Work 1** → *"If you had to train your replacement for exactly one day, what would you make sure they knew that's not in any manual?"* Replaces the v6.69 "craft" card.

**Held — new collision found in this batch:**
- **Unwind 9** ("do something just because it was fun, with zero other reason") is a near-twin of **Unwind 7** ("purely for pleasure that has absolutely no productive value") — same category, same premise. Not entered.

## Patch v6.69 — large approved batch, three of the v6.68 collisions resolved, six new ones held
The user sent a 29-card batch. Five were already applied in v6.68 (Deep 4, Deep 9, Raw 7, Unwind 3, Unwind 9) — no-ops here. Culture 9 unchanged by the user's own note. Deep 1 held pending clarification on a referenced flag that wasn't visible in the batch. The rest split into clean entries and new collisions, checked against the full deck before anything was written.

**Entered — Connect 8/10, Culture 3/4/8, Deep 2, Friendship 9, Life 7/10, Mind 5/8, Self 6, Unwind 2/5, Values 3, Warm 8, Wish 8/9, Work 1/4/6/11.** Full text in the categories above; displaced cards moved to BENCH.

Three collisions held in v6.68 are resolved by this batch:
- **Culture 9 vs Culture 12** — resolved: Culture 9 stays unchanged, Culture 12 gets fresh unrelated wording.
- **Work 4 vs Work 11** — resolved: Work 1's old "strangest job" text relocated to Work 4, Work 11 gets fresh "would you rather" wording. No twins.
- **Life 10 vs Wish 8** — resolved: Life 10 gets fresh wording, freeing Wish 8 to take the previously-held "life seen from the outside" card.

**New collisions found in this batch, held rather than entered:**
- **Culture 5** ("stop talking mid-sentence... just to look at it") vs **Culture 10** ("beauty catch you completely unprepared") — same mechanism.
- **Culture 12** ("return to for the feeling of it, not the meaning") vs **Culture 1** ("piece of art still does something to you, every time") — same mechanism.
- **Roots 7** ("who from school still owes you an apology") vs **Shadow 12** ("Which apology do you still owe?") — overlapping apology theme.
- **Self 7** ("something about getting older turned out better than expected") vs **Life 9** ("what getting older takes... and gives") — near-twin.
- **Values 8** ("most money spent on something impractical") vs **Quick 3** ("greatest extravagance") — same concept.
- **Friendship 8** ("part of your personality shaped by your friends") vs **Friendship 1** ("what did your best friendship teach you") — unresolved from v6.68, Friendship 1 untouched in this batch too.

None of these six are entered. Waiting on the user.

## Patch v6.68 — six approved swaps, five held for collision
The user reviewed a batch of eleven proposed swaps and approved wording for all eleven; six are entered here, five are held back because they'd create a twin with another card (either an existing one or another card in the same batch) and need a resolution first.

**Entered:**
- **Raw 7** → *"Whose way of living makes you question your own choices?"* Replaces "What have you already decided about someone here?" — keeps Raw's uncomfortable honesty while producing insight instead of social poker.
- **Deep 4** → *"Who left your life better than they found it?"* Replaces "Who do you miss who is still alive?" — Deep already carries substantial loss; this adds gratitude without softening the category.
- **Deep 9** → *"Who changed your idea of what a good person looks like?"* Replaces "There was a moment you let someone all the way in. What happened next?" — introduces admiration and perspective change rather than more vulnerability.
- **Self 11** → *"What's something true about you that took far too long to notice?"* Replaces "What's the most predictable thing about you?" — earned self-awareness instead of a description.
- **Unwind 3** → *"What reliably gets you out of your own head?"* Replaces "What are you looking forward to?" — distinctly Unwind rather than generic anticipation.
- **Unwind 9** → *"Describe a moment recently when life felt uncomplicated."* Replaces "What's the first thing you go and find when you get somewhere new?" — closer to Unwind's emotional center (rest, ease) than the old observational card.

**Held — approved wording, but creates a collision:**
- **Culture 9** ("Which artist changed how you look at the world?") duplicates Culture 12's "changed how you think" mechanism in the same category.
- **Work 11** ("Who made you better at your work without ever formally teaching you?") duplicates Work 4's "Which colleague changed how you work?" in the same category.
- **Life 10** ("Who do you know that's built a life you secretly admire?") and **Wish 8** ("What's a life you've seen from the outside and thought: 'how did they end up there?'") duplicate each other — both proposed in the same batch, different categories, same mechanism.
- **Friends 8** ("What part of your personality was shaped by your friends?") duplicates Friends 1's "What did your best friendship teach you that no romance did?" in the same category.

None of these four are entered. Waiting on the user to pick which side of each collision survives.

## Patch v6.67 — worked examples corrected and properly polished
The World answer was misattributed to card 7 in v6.66; it's the answer to **World 10** ("Is progress real?"), not card 7. Fixed. All four answers (Attract 8, World 10, Home 8, Flesh 12) rewritten as proper prose rather than lightly tidied transcription — same point, logic and viewpoint throughout, with the Attract 8 answer specifically de-crudened for general readability.

## Patch v6.66 — worked examples added to house style
New "How this works in practice" section under House Style, with four real cleaned-up answers (Attract 8, World 7, Home 8, Flesh 12) as a concrete illustration of the aperture test. Flesh 5's answer was excellent but stays out of the file — not for public reference.

## Patch v6.65 — two approved cards actually benched this time
**Romance** and **Connect** each gain a bench entry — the cheating-concept card and the boundaries card — both approved in conversation but never actually written into the file. Correcting that gap now rather than leaving them as claims with nothing behind them.

## Patch v6.64 — final Bare/Flesh shuffle
**Bare 9** ← age gap card (moved from 11). **Bare 11** ← the beautiful/strangest-place card, back in its native slot. **Flesh 12** ← "How much do you enjoy making someone wait before you touch them?" (pulled off the bench, filling the slot the place card vacated). The pickup card stays put at Flesh 5. Health-conversation is bumped back to the bench, still approved, just displaced again.

## Patch v6.63 — Bare 9/11 corrected, Flesh 1 tail cut
**Bare 9** → *"What's a health conversation you've avoided having, right when you should have had it?"* Replaces the faked-it card, which was flat (a real "no, never" answer isn't much of a story). Pulled straight off the bench — already approved, just unslotted.
**Bare 11** → *"Is an age gap something that would actually get to you, or just something you'd expect to have to explain to other people?"* Replaces the walked-in-on card, which failed house rule 5 outright — no incident, no answer, dead end for half the table. Also pulled off the bench.
**Flesh 1** loses the tail added in an earlier patch. *"Some touch undoes you. Describe it."* The added clause ("and what it does to you") didn't change the answer — a real description of an undoing touch already carries what it does to you. House rule 3.

## Patch v6.62 — Flesh 4 rebuilt
**Flesh 4** → *"Walk me through undressing someone — the order, the pace, what you notice."* Same territory as the old card, executed as a live narrated sequence instead of a reflective question — more directive, more concrete, genuinely richer answer.

## Patch v6.61 — Connect 4 rebuilt, Unwind 2 off "do you know how to rest"
**Connect 4** → *"Do you wait to make the first move, even when you're the one missing them?"* Replaces the unspoken-need fragment with the reciprocity gap: a category audit found nothing anywhere in Connect asking who initiates, or who's stuck waiting.
**Unwind 2** → *"What hobby have you never gotten tired of, even after years?"* Replaces the rest-capacity card — Unwind had three travel cards and zero on hobbies or absorption, real gaps against the category's own stated ground (time off, vacation, nature, a book, a hobby that gives something back).

## Patch v6.60 — Bare and Flesh trade the story cards
**Flesh 5** ← **Bare 9** (the pickup card) and **Flesh 12** ← **Bare 11** (the beautiful/strangest place card). Both were low-risk, story-based cards that read soft for Bare's blunt/confessional register and fit Flesh's gentler gateway job better — Flesh 5 needed a genuinely new entry-point card after the temperature card was pulled, and the beautiful/strangest card was a stronger genuine "texture" alternative than another material list.
**Bare 9** → *"Have you ever faked it — and did they ever find out?"* Confession-with-a-twist, direct register, ground Bare had never touched.
**Bare 11** → *"Tell about the most inconvenient time you've ever been walked in on."* Same register as the outrageous-situation card at 10, distinct story.
Straight trade, both categories stay at twelve.

## Patch v6.59 — Wish rebuilt (6, 7, 8), World 3 off lawmaking
**Wish 6** → *"What have you been quietly rooting for, in your own life?"* Drops the ✦ — no longer a spicy register. Replaces the fully-open "message from anyone" card, which had no handle, with the broader sense of wanting the category description already promises ("what you chase... what keeps returning") rather than a materialist want.
**Wish 7** → *"If you fast-forwarded five good years, what would you want to see?"* Replaces the disguised-wish card, a near-duplicate of Wish 4 (both were "longing dressed as something else"). Trajectory rather than disguise.
**Wish 8** → *"Which part of someone else's life do you envy enough to think about more than you'd admit?"* Replaces the flaw-or-engine riddle, which rewarded a clever answer over an honest one. Envy of a specific life, not an abstract question about wanting in general.
**World 3** → *"What's something you benefit from that you know isn't fair?"* Off lawmaking entirely — the old card was a debate-club prompt with no personal cost. Personal fairness and privilege is untouched ground in a category about "power, fairness, and the world you're actually living in."

## Patch v6.58 — the user sign-off batch: Mind, Kink, Deep, Raw, World, Between Us, Home, Flesh, Past, Romance, Attract, Values, Carnal
**Mind 2** → *"What do you consistently resist — and when does that break down?"* Keeps the restraint-as-skill idea, restores the original's own second clause instead of a new one.
**Kink 10** → *"When did 'yes' turn into 'actually, no' while it was already happening?"* Clarifies the mid-scene change-of-mind the old wording gestured at without naming.
**Deep 7** → *"What skill did you build out of damage control that now feels effortless?"* Deep 7 was a soft duplicate of Self 7 (hidden struggle). Pivots to a struggle that became a strength — Deep's register, not Self's ground.
**Deep 8** → *"What do the people who love you have to look past on your worst week?"* The blunt "are you easy to love?" invited a rehearsed rating; naming the people and the week forces a concrete answer.
**Raw 12** → *"What's something you've decided isn't worth saying — but haven't fully let go of?"* Old wording was a bare restatement of Raw 1 and 5's withholding move; this one turns on the decision to stay quiet rather than the quiet itself.
**World 7** → *"Do people actually change — or just get better at managing what doesn't?"* Keeps the philosophical-anthropology territory, drops the clinical "improvable."
**Between Us 12** → *"What would you tell me if you knew I could actually hear it right now?"* Resolved the twin with Between Us 2 (the unasked question) by pivoting to a shift that's gone unnamed rather than a question that's gone unasked.
**Home 6** → *"What actually makes you feel at ease somewhere new — and how long does it usually take?"* Resolved the twin with Home 5 (what home feels like) by asking for the mechanism and the timeframe instead of the feeling itself.
**Flesh 1** gains a clause. *"Some touch undoes you. Describe it, and what it does to you."* The old card named the touch and stopped; the category needed the effect asked for directly.
**Past 4** → *"What kept you somewhere long after you knew you should leave?"* Tightened off the three-item em-dash list plus a second question.
**Romance 8** → *"Have you ever loved two people at the same time — and what did you do about it?"* Tightened off the "could a relationship hold it" abstraction.
**Attract 3** → *"Tell about turning someone down — and admit whether you liked being asked."* Tightened off the stacked how-did-you-handle-it / did-you-enjoy-it double question.
**Values 12** loses its tail. *"When did competition make you ugly?"* — cheating-to-win was a second question competing with the first; kept the sharper half.
**Carnal 1** → *"What pulls you out of your body during sex, when it happens?"* Tightened off the three-way menu plus "what causes this."

## Patch v6.57 — the user sign-off batch: Body, Family, Grief, Abyss, Values, closing line
**Body 8** → *"Which version of your body do you still compare this one to?"* Resolves the belongs-to-you twin with Body 2 — comparing against a past self, a photo, or someone else's body is a different mechanism than the in-the-moment ownership Body 2 already covers.
**Body 6** → *"What did pain teach you that you couldn't have learned any other way?"* The old wording ("comfort never could") stated its own conclusion; the player just supplied an example instead of discovering one.
**Body 12** loses its tail. *"When did your body last let you down?"* — "how did you take it" was already implied in any honest answer.
**Family 11** → *"What kind of parent are you — or would actually be? The honest guess, not the hoped-for one."* Reworded to include people who already are parents, not only the hypothetical — the old wording asked only for a worst-case guess and excluded anyone already raising kids.
**Grief 2** → *"What did you grieve before it even happened?"* Old Grief 1 and 2 both fished for the same unresolved loss ("not finished with" / "nobody asks about"), so drawn close together they narrowed the table to one story. Anticipatory grief is new ground nothing else in the deck touches.
**Abyss 10** loses its tail. *"What did you consent to that you didn't actually want?"* — same fix as Body 12; the "why" is already inside a real answer.
**Values 10** → *"What's a rule you break on purpose, every time, without a shred of guilt?"* Old card overlapped Values 8 (both money cards — earning vs. cost). Values ran twelve cards deep with real weight and nothing that cost the player nothing to answer; this is its airy card, same mechanic as Attract 6.
**Closing line** trimmed in the app. Cut "Go on. Go first." — stacking two imperatives right after "no winners" read as the deck ordering the room around immediately after promising it wouldn't. Ends on "Whoever walks through first sets the depth for everyone" instead.

## Patch v6.56 — Attract 6 sharpened
**Attract 6** → *"Which outfit on someone else has never failed on you — and is it the outfit, or the person wearing it?"* The added clause turns a preference list into a real question — whether the pull is to a look or to whoever's in it — rather than just cataloguing outfits. Reviewer wording, converted to house em dash.

## Patch v6.52 — Romance 10 reverted
**Romance 10** back to the retell-love-story card. The surprise card from v6.50 is withdrawn; it never had the user's sign-off for that slot specifically. Bench for now.

## Patch v6.55 — Carnal 7, and Flesh 5 flagged wrong
**Carnal 7** → *"Do you enjoy giving pleasure more, receiving it more, or does the split not matter to you?"* The chase/let-happen/hold-off framing was dropped entirely rather than trimmed again — it was never the interesting question, and the orgasm's importance is already Carnal 9's ground. Giving versus receiving isn't asked anywhere else in the deck. The rough/slow pace alternative was rejected on the grounds that most people experience both within a single encounter, so it isn't a trait a card can usefully ask for.
**Flesh 5 is wrong and known to be wrong.** v6.54 moved the safety card to 10 and refilled 5 with the displaced temperature card, on the assumption it was a straight two-way swap — it wasn't; 5 needed a genuinely new card, not the card 10 no longer wanted. Left as temperature for now, flagged, pending the user's pick.

## Patch v6.54 — the internal key follows, and the safety card moves to 10
**Internal key renamed too.** v6.53 kept the key as `skin` to avoid touching custom cards saved in a player's browser. The user asked for the full rename anyway — every place in the app that keys off level, class, colour and safe-mode gating now reads `flesh`. No live saved sessions existed to protect against; the caution was correct to raise but not needed here.
**Flesh 5 and Flesh 10 swap back.** The safety card belongs at 10, not 5 — the temperature card is the one that's too easy to answer, not the hands card's replacement. Flesh 5 is temperature; Flesh 10 is *"What makes you feel completely safe with someone sexually?"*
**Carnal 4** → *"What's your sexual superpower — and the night it proved you right?"* Combines the two directions on the table: the superpower card draws a story, the *"what kind of lover are you"* alternative draws a reflection. This keeps the story-generating opener and adds the receipt.

## Patch v6.53 — Skin renamed to Flesh, and two cards that only made sense literally
**Renamed to Flesh.** "Skin" kept pulling every new card back into a touch taxonomy, because the name is a body part and a sensation, not a subject — three separate attempts at new cards for it all landed in the same place. Flesh is the older, correct name: archived earlier in this file as *"the body in desire,"* and it's what the category was already doing before the label said otherwise. Label, category description and this doc heading changed; the internal key stays `skin` — eleven other places in the app code key off it (colours, safe-mode gating, presets, custom-card storage), and renaming the key buys nothing visible while risking a player's saved session.
**Flesh 5** → *"What makes you feel completely safe with someone sexually?"* The hands card was cut for being both too soft for the new name and one of three cards in the category keying on the word "hands." Safety has no card anywhere in After Dark, and the category is allowed a gentler entry — that was always its job.
**Flesh 8** → *"How far do you go in public — what are you okay with people seeing?"* The old card asked which touch still gets to you in public, which is Flesh 1 with a location bolted on. This asks about the boundary itself instead.

## Patch v6.51 — Skin and Carnal trade cards
**Skin 3** and **Carnal 8** swap places. The evidence card (teeth, nails, grip, hair) is the raw end and belongs with the act; the come-down card is tenderness after, which belongs with the soft-before category once that category stops being named after a body part. Straight trade, both categories stay at twelve.

## Patch v6.50 — the evidence card, Romance 10
**Skin 3** gains the morning. *"Teeth, nails, grip, hair — what evidence do you want to find on yourself the next day?"* — *evidence* is the word the card was missing, and finding it the next day is the pivot rather than the act itself. It also turns the card to the receiving side, which the category was short of.
**Romance 10** → *"What is something love made you do that surprised even you?"* Behaviour with the surprise as the pivot, replacing the retold-love-story card, which asked for a performance the player had already rehearsed. Dutch written for it.

## Patch v6.49 — reverts, and Romance 9
**Attract 9** back to the voice card. Swapped in v6.48 without the user's sign-off; the chemistry card is unhomed again and stays out until it has an approved slot.
**Skin 4** back to the undressing card. The permission card is withdrawn at the user's call and the slot is open again — the undressing card holds it rather than leaving the category at eleven.
**Romance 9** → *"Do you make the first move, or make sure you get chosen?"* Initiation was missing from the whole deck, and the second half is the card: being chosen is also a strategy. Replaces the age-gap card, which asked players to argue a position rather than say something about themselves. Dutch carried over.
**Standing rule from here:** no card changes without the user's explicit approval, one card at a time. Proposals go in a message, not in a commit.

## Patch v6.48 — Skin opened up, chemistry, the public/private card
**Skin 2, 3, 4** replaced. The category was twelve cards of *which touch does something to you* plus two memory cards, and every one of them was polite. **2** → *"What's something you thought you'd never enjoy until you actually experienced it?"* — discovery rather than preference. **3** → *"Teeth, nails, grip, hair — what do you want left behind?"* — force and the mark it leaves, which Kink 3 does not cover: that card is pain, this one is the trace. **4** → *"What did you finally give yourself permission to enjoy?"* — the permission lens, unused anywhere in the deck until now.
**Attract 9** → *"Who were you drawn to that made no sense to anyone else — and what happened?"* Chemistry, which the deck asked about nowhere. Attract catalogued what attracts you — a detail, an outfit, a voice — four cards deep, and never once asked about the pull that ignores your own taxonomy. The voice card was the most replaceable of the four.
**Values 11** → *"What do you defend in public and doubt in private?"* The old card asked when you last changed position mid-argument and got a date. This asks for the position you are still holding, which is the harder half.
**Skin 10** still open — the temperature card stands until it has a replacement worth the slot.

## Patch v6.47 — identity, the rule card, Carnal 7, house style
**Bare 4** → *"What do people consistently get wrong about your sexuality?"* The old card asked how your understanding of sexuality had changed, which is Bare 5's ground done vaguely — 5 asks the same thing and asks for a specific belief. Identity was the one lens After Dark never used: the deck asked what you've done, liked, remembered and believed, and never who you are to other people.
**Romance 6** → *"What relationship rule do you question more than you admit?"* The monogamy card asked whether the rule was chosen or inherited and most players answered the frame rather than themselves. Naming your own rule and admitting the doubt is the same subject with the contradiction turned on.
**Carnal 7** loses the tail. *"Do you chase coming, let it happen, or hold it off?"* — the three options were the card, and "how does that feel" was a clause the answer already contained.
**House style** written into the file for the first time, and a short version added to the README. Not new rules — a record of what the strongest cards already do, so the next pass is deliberate.

## Patch v6.46 — Skin, Carnal, Attract polish
**Skin 7** loses the front-or-back parenthetical mid-sentence: *"a hand around your throat — or on the back of your neck."* Same two options, read as one line instead of an aside.
**Skin 8** drops "and how far will you go." The card asked which touch gets to you and then asked a second, louder question on top of it; players answered the second and the first went unanswered.
**Attract 1** → *"Someone walks into the room. What makes you look twice?"* The old card handed you the category (a physical detail) before you'd thought about it. Naming the moment instead lets the answer be a walk, a laugh, or a coat.
**Carnal 9** keeps the half worth keeping. The card was two questions stapled together and the first — how do you know it's going well — is Bare 8's ground. *"When does sex stop being about you — and is that a good thing?"* is the part nothing else in the deck asks.
**Carnal 11** → *"Which of your turn-ons did you find through porn instead of real life?"* The motor of the card was never porn in general; it was the sorting job — going over your own preferences and finding which ones arrived on a screen rather than in a room. The old wording asked for influence and got a verdict on the industry. Two clauses were tried and dropped along the way: *and what did it get wrong* turns the card back into that verdict, and *before you did* is true of everything, since the screen is always there first. What the card wants is the route, not the order.

## Patch v6.45 — Carnal 3, Kink 7, stray markers
**Carnal 3** → *"What makes you laugh in bed?"* The sexiest-thing-said card asked you to quote someone else; laughter asks for your own register and gives the category its one card that costs nothing. The file already carried the new wording — this patch brings the three builds in line.
**Kink 7** → *"What kind of words instantly turn you on?"* The old card offered hearing or saying and split the answer before it started; naming the words is the part players actually want to tell.
**Cleanup.** The card array in all three builds carried four stray section markers: `MOVE`, `GROUND` and `EDGE` headed no cards at all, and `SKIN`/`CARNAL` had drifted so both blocks sat under one header. Empty markers removed, the two headers put back above their own blocks. No card text touched beyond the two above.

## Patch v6.44 — Bare, Home, Life, Past
**Bare 11** asks for both places rather than one. The merge in v6.43 collapsed beautiful and strange into an either-or and left card 12 unchanged, which made 12 a subset of 11 — a live duplicate, introduced and now corrected. **Bare 12** → the longest-without card, ground the category never touched.
**Home 10** anchors the second clause on form. "What would it look like" had no handle — architecture, view, era were all valid readings. "What would you live in" names the kind of dwelling without listing options and steering the answer.
**Life 5** → what takes up more of your life than anyone would guess. The old card asked you to audit a whole life for a match and most players stalled; it also carried contentment for the third time, alongside Life 2 and Wish 5.
**Past 6** → the teacher card. School was absent from the deck and this is the version that matters: being seen or being missed by someone with authority over your self-image. It replaces the rather-not-discuss card, added earlier in this session directly on top of the failure card at 8.

## Patch v6.43 — clusters closed
**Bare 11** absorbs 12. The beautiful-place and strangest-place cards were one card an adjective apart and drew the same story; merged, the player picks which they have. Bare 12 is open pending a replacement.
**Mind 5** → the three-hours card, replacing the mind-wanders card. Attention as something that holds you, not where you drift.
**Mind 12** → *"What are you like at three in the morning?"* — sleep placed in Mind rather than Body at the user's call, since what happens at three is mental. Replaces the idea-that-changed-you card, which duplicated Culture 12; Culture keeps it as the easier of the two to answer.
**Home 2** absorbs 10. Both asked about belonging; the merged card names the feeling the old one only implied. **Home 10** → the where-would-you-live card, opening the future of home in a category that only looked backward and inward.
**Self 5** → *"Who decided they didn't like you — and did you let it go?"* The explaining card asked for a quantity and produced a number; being disliked produces a person and a decision. First card in the deck on being on the wrong end of someone's judgement.

## Patch v6.42 — four new domains, play, and parenting
A theme probe found three subjects near zero and one thin. Each new card displaces the weakest or most redundant card in its category.
**Care.** One card in 408 touched care, and it was the abstract asking-versus-accepting question. **Connect 2** → *"When did being needed stop feeling good?"* — the thing carers are not supposed to say out loud.
**Weak ties.** The half-near social world — the regulars, the familiar faces, the people who carry your week without being friends — had one card. **Connect 10** → the regular card, replacing the last-hug card, a yes/no with a soft answer.
**Authority.** Zero cards on your personal relationship with power. **Values 6** → *"Who gets authority over you faster than you'd like?"*, personal rather than political so it plays at a family table and a work table alike. Replaces the raising-your-voice card, adjacent to the staying-silent card at 7.
**Class.** Four cards circled belonging, background and status; none named the codes. **World 6** → the room-that-taught-you card, a scene rather than a position, replacing its own abstract cousin.
**Past gets air.** Eleven of twelve cards were weight, loss or regret, with the scar card carrying the register alone. **Past 9** → the best-trouble card, replacing the category's one abstract binary. **Past 6** → *"What did you go through that you'd rather not discuss?"*, worded without "phase" to avoid echoing card 2, replacing the regret card that overlapped card 1.
**Roots 9** → the played-with-until-it-fell-apart card, giving a deliberately heavy category one card that costs nothing. Replaces the praised-as-a-child card, which paired with the to-be-safe card at 8.
**Family 11** → *"What would you be worst at as a parent — or what are you worst at?"* The deck now asks whether you wanted children at 12 and what you would be like at 11, and both work for people without them. Replaces the family-doesn't-know fragment, whose ground the unspoken-rule card at 2 already holds.

## Patch v6.41 — Attract, Self, Unwind
**Attract 3** gains the handling clause. Asking only whether you enjoyed being wanted made it a feeling card; asking what you did with it makes it a behaviour card, and how people manage unwanted interest says more than whether they liked it.
**Self 5** keeps its original wording and gains the consequence clause: *"— and how does that go over?"* The card was never broken, it was unfinished. Asking how much explaining you do produces a number; asking how it lands makes you check whether the explaining works, which is the part nobody examines.
**Self 7** → what you have had to manage that most people never saw. The deck had no card anywhere on mental health, therapy or coming apart; Deep's you-struggle-with card was the nearest thing in 408. Deliberately clinical-free wording, so it works for a diagnosis and for a bad year alike. Replaces the younger-belief card.
**Unwind 1** → the stayed-outside card. Nothing in the deck touched weather, landscape or being outdoors — the only keyword hit in 408 cards was sex outdoors. Replaces the perfect-day-off card, which duplicated a card in the still-active 36 Questions set, so nothing unique was lost.

## Patch v6.39 — three blanks closed
A theme sweep of all 408 cards found three subjects at exactly zero coverage.
**Siblings.** (Wording changed to option B in v6.40.) Twelve Roots cards about childhood and every person named in them was a parent or another adult — the people you actually spent that childhood with were absent. **Roots 2** → the birth-order card, worded so an only child answers rather than passes. It replaces the inherited-fears card, leaving the parent thread at the understood-them and love-from-watching cards.
**Parenthood.** The deck asked twelve Roots cards about being parented and nothing about parenting, having children, or deciding not to. **Family 12** → *"Did you want children — and has that changed?"*, which works for parents, non-parents, the undecided and those who could not. It replaces the meet-the-family card, the most situational in Family.
**Illness.** Body covered pain, ageing, food, tension and limits but never the body failing. This one was an accident: git shows an injury-and-illness card existed and died as collateral in the v6.14 Move→Body fold, when 24 cards were cut to 12. **Body 12** → *"What has your body been through that it still remembers?"*, restoring the territory and replacing an abstract binary.

## Patch v6.38 — Magical kept as opt-in · Unwind 11
v6.37 is reverted. Removing the Magical set was the wrong trade: the questions have their own charm, and a duplicate only fires when a player switches the set on. The fix is the toggle, not the axe. Magical now sits in `available` in all eight presets and in none of the `on` lists, so it never appears unless someone asks for it — which makes every cross-deck overlap a non-issue rather than a defect. The four replacement cards written for v6.37 are reverted with it; the ambition, do-people-change and autopilot cards are back.
**Unwind 11** → *"What's the smallest thing that makes a day better — and where do you find it?"* — the one card from that batch worth keeping, joining the small pleasure to the place it turns up. *Find* rather than *do*: the pleasure is something you come across, not something you perform.

## Patch v6.36 — Unwind 9 · Self 12
**Unwind 9** → the first-thing-you-find card. Unwind already held three travel cards, so this swaps the abstract one for a concrete one rather than adding a fourth: water, a market, a bookshop and the highest point are four different people.
**Self 12** → what holds you up that isn't a person. The ground card was structurally predictable — it named a role most people can fill with exactly one obvious occupant, and the follow-up clause almost always drew a soft yes. Ruling out people entirely opens routine, work, an animal, water and faith, and keeps the Ground function Self absorbed in v6.15.
Neither card carries Dutch; translations are the user's.

## Patch v6.35 — Culture 5
Culture was nine parts consumption — art, music, story, media — with no civic or built environment anywhere. **Culture 5** → the public-space card, which opens architecture, streets, stations, churches, libraries and parks. It replaces the artist-changed-your-attention card, the weaker half of a soft pair with the last-thing-that-changed-how-you-think card at 12, so the swap also thins that overlap. The reflective framing was chosen over a preference version deliberately: what a place taught you is harder to reach without the card than what you enjoy.
No Dutch on this card — translations are the user's from here on, and a missing one is safer than a wrong one.

## Patch v6.34 — Culture 9 translation
The Dutch on the great-art card was not a translation of the English but a different question. The English asks whether the work absolves the person, a moral question; the Dutch asked whether you can still enjoy something beautiful made by a "rotmens", which is a taste question anyone can wave away, in a register far below the card's weight. Now *"Pleit grote kunst een slecht mens vrij?"* — vrijpleiten carries the same judicial and moral sense as "excuse".
**Known issue:** Dutch coverage is 283 of 408 cards and the quality is uneven across the deck; a full translation pass is outstanding.

## Patch v6.33 — Roots 7
Roots held a three-way overlap: the general emotional climate at 1, permitted feelings at 7, and the self you had to be to stay safe at 8. Card 7 sat in the middle and was squeezed from both sides, so it becomes a scene instead. The card carries no adjective and no implied verdict — a house that was fine produces a real answer, and so does one that was not — and the climate emerges through detail rather than summary. Worded as "when you were young" rather than fixing an age, since not everyone can picture a specific year.

## Patch v6.32 — Home, Us: Intimate, Us: Friends
**Home 7** → the walk-in-right-now card, resolving the object twin with 3. Mess, mid-renovation and pristine are three different self-portraits, and the concrete framing keeps that range while making the player picture it rather than classify it.
**Us: Intimate 9** → the drawn-to-someone-else card, reversed and ending in a call to ask. The old card was not too shocking, it was asymmetric: it made one partner name a third person out loud, with the cost landing on the listener rather than the speaker. Reversed, it asks what the other would want to know and hands the question straight back, so it becomes an agreement between the two rather than a disclosure aimed at one.
**Us: Friends 12** → who you would introduce me to, resolving the what-is-missing twin with 2. The earlier proposal assumed a table young enough to have "before we're old" ahead of it.

## Patch v6.31 — seven-category sweep
**Roots.** 5 → what your upbringing gave you that you are glad of, resolving the parent-as-human twin with 4 and opening ground the category had none of: Roots read as though nobody had a decent childhood, and a good thing you were given is still deep. 3 → the childhood-money card, resolving the inheritance twin with 2. The emotional-weather and allowed-feelings cards are kept: one asks the general climate, the other the specifics, and a house can be peaceful by suppressing whatever does not fit.
**Wish de-conditioned.** Four cards were the same device — remove the obstacle, now what. 2 → the wish already granted, which nothing in the deck asked. 10 → what you want for someone else and cannot give. The braver card and the free-year card stay as the two strongest of the four.
**Home 12** → who you have shared a home with, resolving the what-makes-a-space-yours twin with 6 and putting people into a category that was otherwise objects and feelings.
**Us: Intimate 8** → the mismatched-wanting card, resolving the relive-a-moment twin with 2. Desire that does not line up is the most common thing long couples navigate and the deck did not touch it.
**Friendship 7** → making friends as an adult, replacing the category's one abstract card.
**Romance.** 3 → how you end things, filling the category's largest hole: twelve cards on falling in love and none on leaving or being left. 11 → what you are like single. Both replace the weaker half of a three-card cluster on self-knowledge-through-partners. The age-gap card stays at the user's call.

## Patch v6.30 — Mind 11 corrected
The head-space card introduced in v6.29 recreated the problem v6.18 removed: it asks what you are going through rather than how you think, so the honest answer is usually a worry, which is the rumination cluster coming back through the side door. Replaced with the bad-at-learning card, which sits on the learning territory Mind was rebuilt for and cannot collapse into a worry. The present-tense thread does not need Mind — it already lives in Life 11, Unwind 3 and Past 2.

## Patch v6.29 — air and the present tense
The deck asked about your life, your history and your patterns, and since the Raw rebuild about this evening — but almost nothing about the period you are actually in. Six cards open that ground and give two uniformly earnest categories somewhere lighter to land.
**Unwind 3** → the looking-forward-to card. Nothing in 408 cards asked about anticipation: Wish covers longing and the unrealised, Unwind covered rest, and nothing covered something good that is simply coming. It also resolves the wasted-afternoon twin with Unwind 7, flagged and unresolved since v6.12.
**Self 11** → the most-predictable card. Self had twelve introspective cards and no relief anywhere, in a category that sits in both the open and solo presets. Replaces the money-can't-buy card, the most greeting-card line in the set.
**Work 1** → the strangest-job card, giving the office preset's backbone one card that produces a story instead of a reckoning. Replaces the vaguest of Work's three why-this-work cards.
**Life 11** → what is different this year. **Mind 11** → what is taking up your head at the moment, replacing the analyse-people card (everybody does it, so it does not discriminate). **Past 2** → the phase-you-will-look-back-on card, replacing the haunting-choice card as the twin of Past 6 — both unresolvable counterfactuals.

## Patch v6.28 — Raw description
Category description updated to match the rebuild: "Right now, in this room — no softening". The old wording described manner without subject, which is what let the cards drift into seven versions of the same withholding question.

## Patch v6.27 — Shadow 4
**Shadow 4** reworded off "get away with", which Raw 9 owns in a concrete, time-bound form. The change does more than clear the collision: "what does that let you do" moves the card from deception-for-gain to presentation-as-capability, so fake-it-till-you-make-it becomes a valid answer. That keeps it distinct from the faked-emotion card now at 5 — one is a performance of feeling, the other is how you carry yourself into a room.

## Patch v6.26 — Shadow 5
**Shadow 5** → the faked-emotion card, rehomed from Raw. It asks about a skill built over time rather than a present state, which is why it no longer fitted Raw after the rebuild, and competence at deception is Shadow's register exactly. It replaces the blind-spot card, which was self-defeating in the same way as the dead-ends cut in v6.10 — a blind spot you can name is not one, so players either stall or invent.

## Patch v6.25 — Raw rebuilt
Raw was described by manner rather than subject — "unfiltered, no softening" says how to answer, not what about — so the cards reached for the same device twelve times over. Seven of twelve asked you to name something you were withholding.
The subject Raw actually owns, and the only thing separating it from Deep and Shadow, is **time and place**: it is the one category anchored to this room, tonight. Rebuilt across four territories — state (3, 4, 5), the room (6, 7, 8), the live recent (9, 10), and impulse (2) — with the withholding move kept as a signature at 1 and 12 rather than as the whole category.
Cut: the edited-story card (about your life, not now — a Past card in Raw clothing), the carrying-tonight and real-reason cards (third and fourth versions of the censored card at 1), the truest-thing card (no handle on it), and the no-consequence card, whose conditional removes the cost that makes Raw work. The faked-emotion card is kept at the user's request and benched pending a home.

## Patch v6.24 — Spirit 10
**Spirit 10** → the practice card. Spirit 4 covers borrowed teachings, but nothing covered what people actually *do* — meditation, breathwork, fasting, dance, tantra. Naming the practices rather than a tradition keeps it open to people who belong to none, and the body framing keeps it clear of the presence card at 9. Replaces the coincidence card, which was a belief-without-evidence card in disguise and twinned the belief territory the category already holds.

## Patch v6.23 — Attract 11
**Attract 11** → the self-in-attraction card. Attract had twelve cards about what you find attractive and none about being the object of it. The second clause turns a guess into a live exchange, which is what the category was missing. Replaces the look-you-can-still-feel card, which arrived from the After Dark dedup branch rather than the user sweep.

## Patch v6.22 — Culture 1 · Family 2 and 10 · Past 1 and 12
**Culture 1** → the still-does-something card. The old wording judged how long the work lasted rather than asking what it does to you, which is the feeling the card was after. Kept as a lasting relationship with a work rather than a single encounter, so it does not twin Culture 10.
**Family 2 and 10** to the user's wording, held over from an earlier round.
**Past 1** → the almost-didn't-make-it card, which adds the tension the hinge card lacked. **Past 12** → the younger-self card, warmer than the approval card it replaces, which asked the table to pass judgement on itself. Both were originally proposed for Deep; they are biographical, so Past is where they belong.

## Patch v6.21 — Spirit rebuilt · Warm and Family
**Spirit widened past the Abrahamic frame.** The category had two cards asking the same thing — a conviction held without evidence, and a belief you cannot defend — so one went and the other was replaced. The religion card was not a question and assumed a religious upbringing most players do not have; it becomes what you were taught to believe and what survived, which works whether the answer is a church or nothing at all. Card 4 is now the borrowed-philosophy card, which is where meditation, buddhism, stoicism, hedonism and the rest actually live for most people. The funeral-song card was cut as a straight duplicate of a card in the Magical set. The found-or-made card went as the abstract twin of the new meaningfulness card at 2. Added: gratitude at 7, and presence at 9, worded toward stillness rather than rest so it does not repeat Unwind 2. Death stays in Spirit per the standing rule — Grief is loss of others, Spirit is your own mortality.
**Warm 8** → the quiet-envy card, rehomed from dissolved Make. "Skill" rather than "work" carries the broader sense intended: anything a person makes or does well, not artwork and not employment. It replaces the hill-you'd-die-on card, the last of the stubbornness cluster, keeping Warm pointed at fond and funny answers.
**Family 5** → the pointless-argument card, giving a uniformly heavy category one card that costs nothing to answer. It replaces the won't-pass-on card, which twinned the inherited-trait card at 6 — both asked what you fear repeating.

## Patch v6.20 — the user sweep batch 3
**Connect 8** → the instead-of-how-are-you card, brought back from the bench where it landed when Quick was trimmed in v6.17. Connect is its right home: it is about how people approach you, which is what the category does. It replaces the physical-trust card, the weakest in the set.
**Grief 4** → what surprised you about how you grieved, replacing the ending-that-made-you card. The earlier proposal for this slot carried a verdict inside the question; this one invites the answer instead.
**Grief 6** → what grief changed about what you find important. The category needed this idea — that loss reorders what matters — but the old wording asked for a lesson rather than a specific thing.
**Between Us 11** → the most-me-thing card, replacing the insecurity card. Between Us was uniformly earnest; this gives it one affectionate, funny card that still produces a story.

## Patch v6.19 — Make dissolved · the user sweep batch 2
**Make retired.** The category was gated on an activity rather than an experience, half its cards asked for a stance instead of a scene, and two of them were the same card. Triage kept three: the last-thing-made card to Quick (displacing the coffee order), the repaired-instead-of-replaced card to Warm (displacing the party-skill card), and the creative-jealousy card benched pending a home — note that "work" in that card means output, not employment, so Work is the wrong destination. The `make` level is retired from all three builds. Deck now 396 cards / 33 categories.
**Mind** 2 → the restraint card, built on a sliding scale so it captures both having it and losing it; 9 → the earliest-memory card, whose doubt clause makes it a thinking card rather than a nostalgia one.
**Deep** 5 and 12 replaced. Both retained cards are benched rather than discarded.
**Grief broadened past bereavement.** 5 → who showed up and who didn't; 7 → the how-you-grieve card (placed at 7 rather than 4, since it twinned the card that was there); 11 → what you lost that wasn't a person. Card 6 kept at the user's call.
**Also:** Attract 8 to the user's wording; Family 9 → who knows you best, replacing the inheritance-object card, which assumed a family with something to divide; Past 4 → the stayed-too-long card, trimmed of its "version of yourself" clause to avoid Past 7; Us: Love 5 → the how-do-you-know card, replacing the protect-at-any-cost card as the weaker twin of Us: Love 1.

## Patch v6.18 — Mind rebuilt · Warm 7 (in progress)
**Mind de-ruminated.** Five of twelve cards were the same card — an unwanted recurring thought (old 1, 3, 6, 8, and adjacent 11) — which is what made the category read as trauma-focused. Card 3 kept as the sole survivor of that family; old 1, 6, 8, 11 cut, plus old 7 (unclear premise). Mind is now about thinking itself: habit formation (1), attention (5), the inner voice (6), inherited opinion (7), decision style (8), reading people (11), alongside the retained intuition, recurring-question and idea-that-changed-you cards. Old 10 retained rather than replaced — it is one of the few genuinely intellectual cards in the category.
**Warm 7** → *"Is there something you're genuinely bad at that you still refuse to stop doing?"* — replaces the pettiest-grudge card, which was the third of a disproportion cluster with 8 and 10.
**The user sweep, batch 1.** Connect 6 → the misunderstood card and Connect 7 → the listening card; the two yes/no cards they replace were kept against review in v5.8, now deliberately reversed. Attract 3 → the being-wanted card (restores the *"Being desired does what to you?"* orphan benched when Desire was deleted in v5.5); Attract 4 rephrased to the claimed-type/actual-pattern construction. Values 3 → the luck card, which also clears the defend-what-you-can't-justify twin with the reworked Spirit 8. World 5 → the hard-to-defend political position; World 9 → the worry card, with the action clause dropped so it does not repeat World 2. Work 8 → why you chose this field.
**Length pass.** 15 cards over 95 characters trimmed for wording only, same content, approved per card: Life 6, Self 8, Self 10, Spirit 7, Friends 8, Attract 11, Values 6, World 5, World 8, Work 6, Work 11, Deep 1, Bare 6, Bare 9, Kinks 1. Bare 9 dropped "gut" at the user's request; final wording *"In a relationship, what age difference makes you hesitate, no matter what anyone else would think?"* The user reviewed the remaining nine over-length cards (Attract 4, Attract 6, Values 12, Carnal 12, Culture 5, Body 7, Values 3, Abyss 1, Abyss 11) and chose to keep each as-is over any of the shortened options offered.
## Patch v6.17 — After Dark rebuilt from the ground up
Skin restored as its own category and redefined: **erotic-sensory, the gateway** — touch, scent, temperature, texture, hands, wordless signalling, public charge. Seven gated categories, each with one clear job:
Attract ✦ (the pull, before anything happens) · Skin (the erotic senses) · Carnal (the act, from the inside) · Bare (the honest truths and history) · Kinks (fantasy, power, turn-ons) · Abyss (the far end) · Us: Intimate (the person across from you).
Roughly thirty cards rewritten or newly written to one rule: **cards you can feel, not think** — a card should pull a specific memory or sensation, not invite a definition. Cards that produced an abstraction ("what does really good sex feel like") were replaced by ones that pull a scene ("when did sex last turn you into pure body — no thoughts, just flow").
New ground opened: temperature, texture, wordless communication mid-act, erotica taste, porn's actual influence, aftercare, sex outdoors, waiting/anticipation, the roles you fall into, who introduced you, more than two, consent you gave without wanting it, who in your normal life knows, society's taboo vs your own appetite, confidence and how it's worn.
Cut throughout: duplicate "trace" cards, the three-kiss cluster, weak preference questions, and cards whose premise blocked the answer. Deck holds at 420 cards / 35 categories.

## Patch v6.17 — light tier consolidated: Playful → Warm
The three opener categories (Quick · Warm · Playful) collapsed to two. Their functions: Quick = fast surface momentum; Warm + Playful both = light personality reveal — so Playful folded into **Warm**, now spanning fond → funny. Quick stays as the standalone fast opener.
Best 24 of the combined 36 kept; 12 cut, and 4 cards moved to rebalance. **Quick** takes on *texture you can't stop touching* and *most childish thing that delights you* (from Playful) and *season that fits you* and *what you straighten in others' houses* (from Warm). **Warm** keeps its six fond cards and gains six from Playful (grudge, hill, party-skill, blow-out-of-proportion, gone-too-far, the tired-sentence). Playful 7 reworded to a question: *"What do you knowingly blow out of proportion?"*
Cut (12): Quick — last-photographed, state-of-mind-three-words, most-useless-thing (twin of extravagance), wish-people-asked (benched for a Deep pass). Warm — enjoy-more-than-most (twin of excess), gift-that-hit-the-mark, better-than-you-thought, clothing-when-nobody-impressing (twin of wearing-a-story). Playful — laugh-when-alone (twin of childish-delight), what-you're-smug-about, excess-unapologetically (twin of enjoy-more-than-most), game-you-refuse-to-lose (competition thread lives in Self/Work/Values). The `play` level is retired from all three builds (button, dropdown, color/class/label maps, presets, light-level groups). Deck now 408 cards / 34 categories.

## Patch v6.16 — After Dark rebuilt
Edge and Skin dissolved. The gated wing is now six categories: Attract ✦, Carnal, Kink, Bare, Abyss, Us: Intimate.
Skin's cards redistributed: touch/undressing/breath → Kink; sweat, kiss-you-can-still-feel, whose-hands → Carnal; first-detail, scent, barely-covered → Attract; how-you-want-to-be-held → Us: Intimate. Edge dissolved earlier into Kink (shame) and Bare (pickup, outrageous, most-beautiful/strangest place).
Carnal reframed to the act, from the inside (trace an orgasm, the good-sex flow card, sound, aftercare, outdoors, superpower) — the two duplicate "trace" cards merged. Kink gained a reworked never-acted-on card, dirty talk, the roles card, and the anticipation/wait card. Bare holds the blunt/history/reflective set (importance, solo, count, embarrassing, understanding-changed, sexual-fulfilment, plus the Edge stories). Design rule throughout: cards you can feel, not think. Deck now 420 cards / 35 categories.

## Patch v6.15 — fold: Ground → Self · classic deck removed
Ground folded into **Self** (who you are, and what holds you up); best 12 of the combined 24. Card 8 made two-part: *"There was a time you completely lost your footing. What held — and what did you rebuild first after?"* (absorbs Ground's rebuild-first card). Kept Self's self-perception spine plus Ground's bedrock/crisis cards; the `ground` level is retired from the UI.
Classic deck removed from the app: `CLASSIC_CARDS` deleted from all three builds (archived to `between-us-classic-archive.md`), the 18 Colbert cards preserved in their own `COLBERT_CARDS`, and the `CLASSIC_DECK` toggle removed. Deck now 444 cards / 37 categories.

## Patch v6.14 — fold: Move → Body
Move and Body merged into one **Body** category (the body in motion, and as you live in it). Best 12 of the combined 24, balancing motion (surprise, ownership, joy-of-movement, music-before-head, pushing-to-limit) with the body as a site (tension, pain, skin-comfort, aging, food, denial). Card 7 made two-part for depth: *"Point to the part of your body you have the most difficult relationship with — then the one you'd defend as beautiful."* The `move` level is retired from the current deck (button, dropdown, presets, level-groups, description); classic-pool move cards are untouched (archived). Deck now 456 cards / 38 categories.

## Patch v6.13 — twin fix + Self sharpen
Warm 9 → *"What's one thing you're better at than you thought you would be?"* — resolves the pleasure-for-its-own-sake twin with Unwind 7 (Unwind keeps that card).
Self 12 → *"Can you actually receive care — or do you find a way to turn it into something you have to manage?"* (adjacent to Connect 2's asking-vs-accepting-help, but distinct: the deflection pattern, not the comparison).

## Patch v6.12 — category sweep, batch 2
Roots 5 → *"When did you first realise your parents were just people?"* — resolves the love-from-parents twin with Roots 10.
Life 9 → *"What does getting older take from you that you didn't expect, and what does it give?"* — aging moves here from old Self 8.
Unwind 3 → *"What would a truly wasted afternoon look like for you — and how often do you allow it?"*; Unwind 7 → *"What's something you do purely for pleasure that has absolutely no productive value?"* (flagged: overlaps Warm 9's pleasure card — differentiate on a later pass).
Self 6 → *"When are you most lonely — and is anyone around when it happens?"*; Self 8 → *"Do you take up space in a room, or fold into it?"* (the parked Move card); Self 12 → *"Is there a noise in your head that you've learned to live with?"*

## Patch v6.11 — category sweep, batch 1
The user sweep across Quick, Warm, Playful, Culture, Move, Life, Home, Roots, Past, Unwind — stronger, more felt cards replacing weaker ones.
Quick: 2 back to "what song's stuck this week", 4 → greatest extravagance, 10 → state of mind in three words, 12 → "wish people asked instead of 'how are you'".
Warm: 9 → last thing done purely for pleasure, 11 → "suspiciously specific amount about".
Playful: 3 rephrased (die-on-a-hill), 4 → useless-in-a-crisis-great-at-a-party skill.
Culture: 1 → art that stayed with you longer than it should, 10 → work of art that stopped you in your tracks, 12 → last thing that changed how you think.
Move: 1 → body surprising you, 3 → when your body feels like it belongs to you (the take-up-space card is parked for Self), 6 → music reaching your body before your head, 8 → how your body feels doing something it's good at.
Life: 2 → what would make your life feel more your own, 4 → ideal ordinary day (a Tuesday that felt right), 6 → something costly you'd do exactly the same again, 12 → if you stopped explaining why you can't.
Home: 3 → object that survived the most versions of you, 5 → what home actually feels like.
Roots: 3 → catching a parent's trait in yourself, 4 → "the day you finally understood something your parent did" (moved from Past 2), 10 → what you learned about love from your parents.
Past: 2 → the choice that haunts because you'll never know, 6 → what you'd do differently and whether it'd matter, 7 → the version of yourself hardest to let go of.
Unwind: 2 → what rest actually feels like.

## Patch v6.10 — dead-ends, command density, World sharpen
Dead-ends fixed: Mind 4 (understand-but-can't-explain, self-defeating) → *"When has a gut feeling known more than you did?"*; Ground 4 (principle you never think about — premise blocks recall) → *"What rule do you live by that you've never said out loud?"*; Home 8 kept the kitchen window but dropped the "Describe" command → *"The view from your kitchen window — what could you look at every day and never tire of?"*
Command-card density reduced: 16 flat "Name…/Describe…" cards softened into statement nudges (Warm 5, Playful 7, Culture 2/8/12, Life 5, Unwind 1/3/4/11, Mind 2, Spirit 11, Values 1, Friendship 6, Self 6, Shadow 3), varying the openers so they don't all become "You…". Strong physical/theatrical imperatives (Sing, Point to, Quote, Show me, Strip away, Take us to, Walk me through, Tell about a moment) deliberately kept.
World 1 sharpened, pulled from the classic deck: "This era will be judged for..." → *"What's something the next generation will judge this one harshly for?"*

## Patch v6.9 — Quick/Roots cleanup
Quick 7 (last thing you said out loud to yourself) cut — no real answer, it stalls the table → *"What smell makes you instantly hungry?"* Quick 9 (first minute home) cut as a twin of Life 1 (first thirty minutes after waking, which is kept) → *"What nickname do you go by — and who gave it?"*
Roots twin resolved: "what's strange about your family you only see now" and "the moment you realised your normal wasn't" said the same thing. Kept the scene-based one (Roots 11 — stylistically distinct from the rest of Roots); Roots 2 → *"Which of your parents' fears did you inherit?"* Roots 5 (did anyone let you win — a competition-thread card whose Roots fit was thin) → *"What did love look like in the house you grew up in?"* — both new cards are formative, and the second warms a dark category.
Roots 12 softened: "who should not have been given a child" condemned the adult in absolutes → *"Which adult from your childhood were you never quite safe with?"* — keeps the door open to hard upbringings, centres the child's safety instead of a verdict.

## Patch v6.8 — feel-feedback pass
Culture de-consumed: it was heavy on media and light on feeling. Culture 1 (book given away → *"Stand in front of one work of art again — which, and what does it do to you?"*) and Culture 10 (page/episode/track → *"When did a live performance — theatre, dance, a gig — get under your skin?"*) bring in visual art, theatre, dance, live performance — and put the felt encounter first.
Move 5 was the walk-on-autopilot card — a twin of Life 10 (day-on-autopilot). Cut the second autopilot; Move gets real movement instead → *"When did you last move purely for the joy of it — no goal, no fitness?"*
Roots 8/10 were both childhood-self-protection cards ("to be safe you had to be..." / "learned to hide..."). Roots 10 → *"What did you spend hours doing as a kid that nobody made you do?"* — a different door into the same childhood, not survival.
Playful 1 (irrational food rule) cut — didn't land → *"What's the most childish thing that still delights you?"*
Text refresh folded in from the working draft: Warm 11 wording, Culture 1 base, Move 2 (heart pound), Past 10 (best story), World 2 (part of the world's state feels partly yours), Us: Friends 12 (what could this friendship use more of), Wish 6 (message you hope to receive).
Duplicate resolved: the wearing-a-story card moves to Warm 8 (as the working draft intended) and Quick 12 — the old home of that card — becomes *"Which word do you always spell wrong?"*

## Patch v6.7 — Abyss jargon RESTORED (v6.6 de-jargoning reverted)
Scene and vanilla restored to 3, 6, 7, 12. The de-jargoning diluted exactly what the category was built to reach. Since the deck is digital, the gatekeeping moves to a category tagline instead of being smuggled into every card.

## Patch v6.6
Quick 8: emptying a bag is slow and physical → "What's the strangest thing someone might find in your bag?" (answerable from memory, hypothetically, in seconds).
Spirit 8: prayer card cut — it locates the answer outside the person, in a deity they may not have → "What do you believe that you cannot defend?"
Playful 6: guilty-pleasure card cut — obvious or contrived answers, no second layer → "What are you smug about?"
Abyss self-declaring: cards 1, 5, 6, 9, 12 rewritten to carry their own context — scene, darkest rooms, extreme-vs-gentle, the drop after intensity. A player who doesn't know what "Abyss" means now learns it from the card, not from an intro.

## Patch v6.5
Quick 7: "which chair in this room" cut — assumed a seated indoor setting. The deck gets played in cars, on the street, in elevators; no card may assume furniture. → "What's the last thing you said out loud to yourself?"
Think-vs-talk card: already removed in v6.2 (Mind 9 is now the competition card).

## Patch v6.4
Roots 7 broadened to all emotions: "Which feelings were allowed in your house — and which weren't?" This twinned with Roots 1 (emotional weather), so Roots 1 was cut and "Given the power, rewrite one thing in your upbringing" restored there — it was the stronger of the two and shouldn't have been the victim.
Deep 4 → "Who do you miss who is still alive?" The never-told-anyone card is cut: it collided with Deep 1, which is the better card.

## Patch v6.3 — gap-filling
Money: Life 11 (can't afford / pretend not to want), Values 8 (would you tell this table what you earn — replaces marriage verdict).
Alone: Ground 12 (good at being alone, or just used to it — replaces non-negotiable fragment). Connect 2 kept; empty-evening card dropped.
Anger: Roots 7 (were you allowed to be angry — replaces rewrite-your-upbringing), Shadow 8 (has your anger ever frightened someone — replaces standing-battle).
Roots 2 rewritten, not cut: "What's strange about your family that you only see now?" — present tense, not limited to rules.
Food: Body 9 (actual relationship with food — replaces "is your body you, or yours").
Being wrong: Values 11 (changed position mid-argument). Connect 9 rewritten to "Who did you forgive, without ever telling them?" — the apology-received card dropped in its favour.
Aging: Family 7 (your parents are getting old — replaces the children-assuming legacy card), Past 11 (which year simply vanished — replaces "is regret useful").
Small: Playful 5 (what makes you laugh when you're alone — removes the last tech reference in the deck), Deep 4 (never told anyone, not from shame).

## Patch v6.2 — play/competition thread
Eight cards added as a thread, not a block: Playful 11 (game you refuse to lose), Self 10 (are you a good loser), Roots 5 (did anyone let you win), Shadow 9 (do you cheat at games), Work 8 (competitor who made you better), Connect 10 (win alone or lose together), Values 12 (when competition made you ugly), Mind 9 (someone is simply better than you). Victims: fictional-character, know-yourself-meta, praised-as-a-child, cruelest-thought, first-week/after-a-year, closeness-abstract, rule-broken-cleanly, think-vs-talk. Skin 9: "half-covered" → "barely covered" (half sets a thought pattern; barely stays open).

## Patch v6.1 — twin audit
Fifteen cards replaced. Cut clusters: unspoken-desire (7 cards → 3: Edge 1, Kinks 7, Us: Intimate 1); Ground certainty (3 → 1, kept 11); Ground collapse (3 → 1, kept 6); Grief unresolved-loss (3 → 1, kept 1). True twins resolved: Culture 2/8, Life 8/9, Flesh 8/9, Kinks 2/6. Skin 9 → lingerie variant.
New ground opened by the replacements: shame in sex, watching/being watched, half-covered bodies, tempo as bodily default, inherited grief, who you became after a death, unbroken promises, rebuilding from zero, underrated love, doing something purely for fun.

Changes from v4: Abyss safeword card · Desire category added (✦) · Ground rebuilt to Shadow-caliber · Us-categories de-Wh'd · Unwind de-depleted · all point fixes. Change log at bottom.

✦ = spicy, non-gated · 🔞 = After Dark

---

## Patch v6.0 — opening-variation pass (US-086 compliance)
Before: What/What's = 196 cards (40%), Which = 72 (15%) → 55% of the deck on two constructions, over the US-086 ceiling.
After: What = 71 (14%), Which = 72 (15%), What's = 17. Remaining spread across imperatives (Name, Tell, Describe, Admit, Confess, Defend, Point, Sing, Empty, Walk me through — 60+), second-person statements ("You lie most consistently about...", "Your body asks for something you routinely deny it..."), scene-setters ("It's 2 a.m.", "Someone is close.", "The novelty burns off."), fragments, and conditionals.
108 cards rewritten. Essence unchanged in every case — only the construction. The second-person statement form ("You're still waiting for someone to notice...") is the biggest gain: it asserts the thing as true of the player before asking, which removes the escape route that "What are you waiting for?" leaves open.

## Patch v5.9
Friendship 4 → "Which friend gets the honest version of you — and which gets the polite one?" (trait-list card out; friction in). Values 7 → "When did you stay silent and shouldn't have?" — the Leuterspel party scenario (H7) cut: hypothetical, scripted, and it collided with the new Friendship 4. The replacement asks for the real event instead of the imagined one, and covers all silence, not just a friend at a party.
**Friendship-over-time:** covered by Friendship 12 ("Are you a better friend now than ten years ago — by whose measure?"). Deliberately not adding a second — the change-over-time story would be told twice.

## Patch v5.8 — agreed mechanical fixes
Quick: this-or-that reduced from 5 to 2 (coffee order, shower). Cut: sweet/savoury, window/aisle (overused), cash, salt/pepper, eaten-standing-up (flat), last-text (phone card returning through the back door), currently-avoiding (not a ten-second question — it's a Raw card in disguise). Final twelve reach untouched ground: possessions, small shame, homecoming ritual, what you're wearing.
Home 1: cut as duplicate of the "I feel at home the moment..." fragment → "Who is allowed in your home unannounced?" (boundary/intimacy, new ground for Home).
Life 8: time-ownership fragment cut (third such card in Life) → "What are you putting off that you know you'll regret?"
Culture 8: "whatever its worth" clause cut — it steered toward money/status → "Which celebrated work of art do you find genuinely bad?"
Move 1: descriptive/adjectival → "Your body can still do something that surprises people..."
Warm 2: "far more than it deserves" steering clause cut → "One small thing can ruin your entire morning. Which?"
**Kept against review, with reasons:** Connect yes/no cards (they force a specific person to mind — that's strength, not awkwardness). Raw jealousy (the risk named is a facilitation risk, not a card flaw). Grief closure (one abstract card among ten concrete ones is variety per US-084, not dilution). Past twenty-year-old, Ground who-is-your-ground (not broken; Ground-includes-people is a design choice, deliberately kept).

## Patch v5.7 — mechanical-emptiness pass
**Quick de-phoned:** 7 of 12 were phone cards (apps, emoji, sound/silent, lock screen, saved-for-later, first-thing-checked, last-photographed). All replaced with tech-free 10-second cards (unneeded purchase, disgrace drawer, cash, always-late-for, chair-choice, bag contents, salt/pepper). Life 11 (phone in three words) also cut — deck is now tech-reference-free and will not date.
**Roots hardened:** name-story, childhood-friend-surprised, dinner-table, kept-tradition → "At home, to be safe, you had to be..." / "Before you were ten, you'd already learned to hide..." / "You grew up around something you thought was normal. It wasn't." / "Who in your childhood should not have been given a child?" Roots now has a door for upbringings that were not survivable in a fond register.
**Exuberance in:** Playful 9 (gloriously too far) and 10 (excess, unapologetically) replace walk-in song and conspiracy theory.
**Summary/list cards cut:** Mind 11–12 (best-thoughts-location, think-in-language) → "what do you think about far more than you let on" / "which idea changed you, and how did it get in". Grief 9 (how do you grieve) → "what does nobody know you still do because of them". Body 11 (illness→lesson, pre-loaded the answer as meaning, US-085 violation) → "which injury or illness does your body still remember". Family 11 (family showed up) → "what does your family not know about you". Us: Friends 7 (twenty years) → "what would end this friendship". Us: Love 8 (better than any couple) → "tell me what you'd change about us if I couldn't take it personally".
**Rejected from review:** all Quick/Warm/Playful "not revealing enough" flags (category confusion — those cards are doing their job per US-012/083), all broad-philosophy flags (deliberate design).

## Patch v5.6
Attract 1 stripped of steering examples → "Which specific details do it for you — every single time?" Blunt 2: non-human question cut (toys covers the territory); sex-importance confession moved in from the bench. Carnal 10 → "Alone or with someone — what does a toy give you that no body can?"

## Patch v5.5
Desire orphans placed. Attract 12: "being desired" in, "physical detail that undoes" out — it was the mirror of Attract 1 (both elicit a list of physical details, one positive one negative; same story twice). Carnal 12: lust↔wellbeing barometer in, "how important is sex in your life" out — both occupied the sex-in-life-context slot; the barometer version produces self-observation nobody's been asked before, the importance version produces a rating.

## Patch v5.4
Desire category deleted (weakest of the adult wing). Toys → "what do they bring that even a partner can't?" Kinks 7 sharpened to fetish-specific (dedup vs Flesh 6 unfulfilled-fantasy). Blunt 9 → count with breakdown invitation. Orphans worth remembering from Desire: "Being desired does what to you?" and the lust↔wellbeing card — available if a swap ever opens.

## Patch v5.3
New category **Blunt 🔞** — the direct-to-a-fault Leuterspel register isolated: Edge 10 (unsafe-persuasion), Flesh 6 (non-human), Flesh 7 (broadened to fast-or-slow), Flesh 8 (own-sex nakedness) moved in, plus 8 new in the same register (faked orgasm, walked in on, off-limits partner, longest drought, count, STI test, which-sex-delivers, paid/been-paid). Edge 10 ← strangest-place (from Carnal). Carnal 10 → "Toys: what do they bring that hands don't?" Flesh 6–8 refilled on-theme: unfulfilled fantasy (outright), arousal-trace, loud/silent.

## Patch v5.2
Edge 8 broadened: sent/received first, then travelled-further-than-intended. Edge 9 (Leuterspel H5, consent-uncertainty) cut — overlapped H6 at Edge 11; beautiful-place moved into its slot from Carnal. Carnal 4 → responsibility-for-partner's-pleasure (reframed K10, back in). Skin 9 → "What's the most intimate part of sharing a bed that isn't sex?"

## Patch v5.1
Desire 4 → "Would you rather be desired or understood?" Giving/receiving pleasure moved to Carnal 5. Carnal 9: orgasm-as-job (Leuterspel K10) cut for crude framing — "discovered embarrassingly late" restored in its place; its performance-pressure territory partly covered by Carnal 3 anyway. Friendship 8 restored to friends-version. Abyss 10: "spoken" → "used".

## Change log v4 → v5
Abyss: 10 → safeword story (spoken, or should-have-been; covers you and others). Home: 9 simplified to "Your home tells people something about you. What?" Skin: 5 restored to best-non-sexual-touch (your call — agreed it's Skin). Edge: 3 specified "sexually"; 4 trimmed. Desire ✦: new category — includes lust↔wellbeing (5) and giving/receiving (4). Culture: 12 → what you enjoy that doesn't fit your image. Unwind: 1, 2 rebuilt away from depletion (kept 3, 5). World: 12 → ask-the-world-one-question (Magical register). Work: 9 → talent-never-profession (replaced compliment-replay). Grief: 12 → "loss I saw coming..." (12 and 3 both led to a dead loved one — 3 keeps that story). Death-closeness lives in Spirit 6, not Grief — deliberate: Grief is about loss of others, Spirit about your own mortality. Us: Friends: 4 → what-friendship-survived (overdue-conversation stays exclusive to Between Us); 12 → "Ask me, right now, for more of something." Us: Love + Us: Intimate: de-Wh'd (~half now imperatives/statements). Us: Intimate 9 → "Teach me something about your body I should already know." Lens: 7 → online-vs-room behaviour counterpart. Ground: rebuilt — 2, 3, 5, 8, 9 replaced with Shadow-caliber depth. Wish: 9 → free-year question. Friendship: 8 broadened to "people" (your sought-out question — it already existed in friend-form; now generalized).
