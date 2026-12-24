# Writes ../output/Design_Information.md and one ready-to-copy .md per design. HEX codes are checked against lib/designs.js.
import re, pathlib
R = pathlib.Path(__file__).parent; src = (R/'lib/designs.js').read_text(); OUT = R/'../output'; OUT.mkdir(exist_ok=True)
CW = 'majlis perkahwinan, walimatulurus, kad kahwin digital, digital wedding invitation, digital e-card, animated video invitation, bismillah'
D = {
1: dict(code='E08', name='Engagement Midnight Meadow', cat='Engagement (E)', sub='Floral Arch', ev='Majlis Pertunangan', theme='Moonlit wildflower meadow around a maroon arch', style='Floral, Romantic, Islamic, Illustrated', pal='Burgundy & Plum', cust='Midnight Green & Maroon',
 short='A deep maroon arch glows under a small gold moon while lilies, lavender and callas grow up from a dark green meadow.',
 full='Midnight Meadow sets your engagement in a quiet garden after dark. The names sit inside a tall pointed arch in deep maroon, edged with fine gold lines and topped with a crescent moon and tiny stars. Around it, a forest green background carries faint botanical line drawings, and a meadow of white lilies, cream anemones, golden daisies, lavender and pale callas grows from long grass at the base. In the animated version the meadow grows up from the ground, the arch fades in, butterflies drift past and small golden fireflies rise between the pages.',
 tags='engagement, majlis pertunangan, tunang, kad tunang digital, digital engagement invitation, digital e-card, animated video invitation, bismillah, floral, romantic, islamic, illustrated, forest green, maroon, gold, dark theme, arch, crescent moon, wildflower, lily, lavender, calla lily, butterfly, fireflies, garden, night garden',
 cols='Forest green, deep maroon, soft gold, ivory, lavender, golden yellow, meadow green', sw=[('Midnight Forest','#121c14'),('Forest Green','#24382a'),('Deep Maroon','#561a2a'),('Soft Gold','#dfc489'),('Ivory Text','#f3e7dc'),('Lavender','#8f7cc8'),('Daisy Yellow','#f5c84e'),('Meadow Green','#5f7d52')],
 con='A garden seen by moonlight. The dark, saturated background makes the names and gold lines glow, and the meadow keeps it soft and natural instead of formal.', best='Couples who want a moody, romantic engagement card that is not the usual pastel. It suits evening events, garden venues and maroon or emerald outfits.'),
2: dict(code='W12', name='Wedding Gilded Ruby Mirror', cat='Wedding (W)', sub='Elegant', ev='Walimatulurus', theme='Gold mirror frame with a ruby rose garland', style='Elegant, Luxury, Classic, Floral', pal='Champagne & Gold', cust='Champagne & Ruby',
 short='An ornate gold mirror frame hangs on champagne drapery, wrapped in a garland of ruby roses and soft eucalyptus.',
 full='Gilded Ruby Mirror borrows the feeling of a grand hotel foyer. A carved gold frame with shell ornaments stands against soft champagne drapery, and a garland of ruby roses, tiny ivory blossoms and grey-green eucalyptus falls over its shoulders. The wording sits on a clean ivory centre, so every detail stays easy to read. In the animated version the drapery settles, the frame appears, the garland is laid around it rose by rose, and light petals fall through each page.',
 tags=CW+', elegant, luxury, classic, floral, gold, champagne, ruby red, ivory, eucalyptus, gold frame, mirror frame, ornate, drapery, rose, rose garland, ballroom, hotel wedding, grand reception',
 cols='Champagne, antique gold, ruby red, deep wine, ivory, eucalyptus grey-green', sw=[('Champagne','#e9dcc4'),('Antique Gold','#d9b04c'),('Dark Gold','#8a6630'),('Ruby Red','#a01c31'),('Deep Wine','#5a0a18'),('Ivory','#fffaf2'),('Eucalyptus','#8ba08a')],
 con='A classic gilded mirror dressed for a wedding. Gold gives it formality, and the ruby roses give it warmth and one clear accent colour.', best='Ballroom and hotel receptions, and couples with a red, champagne or gold theme who want a rich, traditional look.'),
3: dict(code='W13', name='Wedding Azure Lake', cat='Wedding (W)', sub='Elegant', ev='Majlis Kesyukuran', theme='Blue mountain lake with a bluebird and blue roses', style='Illustrated, Elegant, Floral, Islamic', pal='Powder Blue', cust='Azure Blue',
 short='Misty blue hills, a still lake and a bright bluebird frame a clean ivory card with a stepped navy border.',
 full='Azure Lake is a calm landscape invitation. Layers of misty blue hills fade into the distance above a still lake, with watercolour clouds drifting overhead. An ivory card with a stepped, Art Deco style navy border holds the wording, with blue garden roses at the corners and a bluebird perched at the top edge. In the animated version the clouds move slowly, the bird flies in, the roses open and small blue petals float across the water.',
 tags='majlis kesyukuran, kesyukuran perkahwinan, '+CW+', illustrated, elegant, floral, islamic, powder blue, navy, sky blue, ivory, lake, mountain, landscape, bluebird, blue rose, clouds, art deco border, watercolour, calm',
 cols='Powder blue, sky blue, cobalt, navy, warm ivory, soft white', sw=[('Mist Blue','#dce9f2'),('Sky Blue','#a9cdf0'),('Cornflower','#7eb0e4'),('Cobalt','#2f5fa8'),('Navy','#22427a'),('Warm Ivory','#fdf9f0'),('Stamen Gold','#e4b84c')],
 con='A peaceful view with plenty of air. One colour family in many tones keeps it refined, and the bird gives it a small sign of good news.', best='A kesyukuran or small reception, lakeside, highland or outdoor venues, and couples with a blue or navy theme.'),
4: dict(code='W14', name='Wedding Pressed Petals', cat='Wedding (W)', sub='Floral', ev='Walimatulurus', theme='Colourful pressed flowers on cream paper', style='Floral, Vintage, Playful, Minimal', pal='Soft Pastel', cust='Pressed Garden Mix',
 short='Bright pressed flowers scatter around a fine gold oval tied with a hand-drawn bow on warm cream paper.',
 full='Pressed Petals looks like a page from a flower-press album. Poppies, anemones, cosmos, tulips, ferns and lavender in cheerful colours are laid out one by one on textured cream paper, each with fine petal veins. The wording sits in a thin gold oval finished with a single-line bow, set in a classic serif. In the animated version the flowers land on the paper one after another, the gold oval and bow draw themselves, and loose petals drift down the page.',
 tags=CW+', floral, vintage, playful, minimal, colourful, pressed flowers, wildflower, poppy, anemone, tulip, lavender, fern, cream, gold, line bow, garden wedding, cottagecore, botanical',
 cols='Cream, antique gold, blush pink, sky blue, sunny yellow, lilac, burgundy, fern green', sw=[('Cream Paper','#fdf9ee'),('Antique Gold','#94742f'),('Blush Pink','#f3a9b8'),('Sky Blue','#7fb2ea'),('Sunny Yellow','#f7c948'),('Lilac','#c3a4e0'),('Burgundy Petal','#8e1f34'),('Fern Green','#5a7a4b')],
 con='Memories kept between pages. Many colours are balanced by a lot of cream space and one thin gold line, so it feels happy but still tidy.', best='Garden, daytime and open-house weddings, and couples who cannot choose just one theme colour.'),
5: dict(code='W15', name='Wedding Cocoa Ruby Lace', cat='Wedding (W)', sub='Elegant', ev='Majlis Perkahwinan', theme='Lace table runner with ruby dahlias and hummingbirds', style='Elegant, Vintage, Classic, Floral', pal='Mocha & Earth', cust='Chocolate & Ruby',
 short='A cream runner edged in crochet lace lies over dark chocolate, with ruby dahlias and two green hummingbirds.',
 full='Cocoa Ruby Lace feels like a table laid for a special dinner. A smooth cream runner with crochet-style lace and small pearls lies across a dark chocolate background. Ruby dahlias, ivory blossoms and fern leaves gather at the top and bottom, and two green hummingbirds hover beside the lace. The initials appear as a layered monogram above the names. In the animated version the runner unrolls, the lace appears along its sides, the flowers grow in and the hummingbirds fly into place.',
 tags=CW+', elegant, vintage, classic, floral, chocolate, brown, cream, ruby red, lace, crochet lace, pearl, dahlia, hummingbird, monogram, initials, fern, mocha',
 cols='Dark chocolate, cream, lace beige, ruby red, deep wine, leaf green', sw=[('Dark Chocolate','#2c1b12'),('Cocoa','#3b2417'),('Cream Runner','#f4e6cf'),('Lace Beige','#eadabc'),('Ruby Red','#a01f33'),('Deep Wine','#5f0c1b'),('Hummingbird Green','#4f7a52')],
 con='Heirloom lace against dark chocolate. The strong contrast makes the centre easy to read, and the birds add a small surprise.', best='Evening and indoor receptions, vintage or rustic themes, and couples who love brown with a red accent.'),
6: dict(code='W16', name='Wedding Burgundy Velvet Lily', cat='Wedding (W)', sub='Elegant', ev='Majlis Walimatulurus', theme='White lace arch on burgundy velvet with lilies', style='Elegant, Luxury, Romantic, Islamic', pal='Burgundy & Plum', cust='Burgundy & White',
 short='A white lace arch stands on rich burgundy velvet, with open white lilies and deep red blooms at its base.',
 full='Burgundy Velvet Lily is a formal design with a soft touch. A tall white arch with a wide border of crochet lace stands out against folds of burgundy velvet. Large white lilies with golden stamens rest among dark red blooms along the bottom edge, and a smaller spray sits at the shoulder of the arch. Flowing signature-style names lead the page. In the animated version the lace arch fades up from the velvet, the lilies open, light glints appear and dark petals fall slowly.',
 tags=CW+', elegant, luxury, romantic, islamic, burgundy, maroon, wine red, white, velvet, lace, lace arch, lily, white lily, arch, formal, evening wedding',
 cols='Burgundy, deep wine, velvet maroon, white, ivory, pale stamen green, olive leaf', sw=[('Velvet Burgundy','#6d0f20'),('Deep Wine','#3a0510'),('Rose Red','#8c1c32'),('Lace White','#fbf8f5'),('Lily Ivory','#fffdf8'),('Stamen Bronze','#b0823a'),('Leaf Green','#5c7046')],
 con='Velvet, lace and lilies: three textures from a formal wedding. The bright white arch keeps the dark background from feeling heavy.', best='Formal evening receptions, burgundy or maroon wedding themes, and couples who want strong contrast and a romantic script.'),
7: dict(code='W17', name='Wedding Iris Watercolour', cat='Wedding (W)', sub='Floral', ev='Majlis Perkahwinan', theme='Pink and lilac irises on textured art paper', style='Floral, Minimal, Romantic, Modern', pal='Soft Pastel', cust='Iris Pink & Lilac',
 short='Tall pink and lilac irises rise from soft watercolour washes on textured white art paper.',
 full='Iris Watercolour keeps things light. The background is textured art paper with soft washes of pink, lilac and green in the corners. A row of tall irises in rose pink and violet stands along the bottom, with fine petal veins and golden centres, and the wording sits in the open space above in a plum serif. In the animated version the colour washes spread, the leaves and stems grow, the irises open one at a time and a butterfly passes through the page.',
 tags=CW+', floral, minimal, romantic, modern, pastel, pink, lilac, purple, plum, iris, watercolour, art paper, butterfly, spring, garden, airy',
 cols='Paper white, rose pink, lilac, violet, plum, soft leaf green, warm yellow', sw=[('Paper White','#f6f3ec'),('Rose Pink','#f3bcd2'),('Soft Lilac','#dcc0ea'),('Violet','#8a3a72'),('Plum Text','#7d2850'),('Leaf Green','#7d9257'),('Iris Gold','#ecb04a')],
 con='A botanical painting with the names as its caption. The empty space above the flowers is part of the design, so the wording can breathe.', best='Couples who like clean, modern layouts with one strong flower, daytime events, and pink, lilac or purple themes.'),
8: dict(code='W18', name='Wedding Swan Lake Blush', cat='Wedding (W)', sub='Fairy Tale', ev='Majlis Perkahwinan', theme='Two swans under a wisteria arch', style='Romantic, Illustrated, Floral, Islamic', pal='Blush & Rose', cust='Blush Pink',
 short='Two white swans meet on a pale green lake beneath a trellis arch heavy with pink wisteria.',
 full='Swan Lake Blush tells a small love story. Two swans face each other on a calm lake with lily pads, framed by a green trellis arch. Pink wisteria and roses hang from the top, tall pink callas stand at both sides, and the sky fades from rose to cream behind soft clouds. In the animated version the arch appears first, the wisteria falls into place, the swans glide in from each side until they meet, and small petals drift down to the water.',
 tags=CW+', romantic, illustrated, floral, islamic, fairytale, blush pink, rose, mint green, swan, swan lake, wisteria, calla lily, lily pad, trellis, arch, garden, dreamy',
 cols='Blush pink, rose, wisteria pink, trellis green, lake mint, soft white', sw=[('Blush','#fdeeee'),('Petal Pink','#fbd5dc'),('Wisteria Pink','#f2a5ba'),('Deep Rose','#c25f83'),('Trellis Green','#86995a'),('Lake Mint','#cfe0d6'),('Swan White','#ffffff')],
 con='Two swans that meet at the middle of the page, just as the couple do. The arch keeps the eye on them and on the names above.', best='Couples who love fairytale and garden themes, blush pink weddings, and anyone who wants a sweet story in the video.'),
9: dict(code='W19', name='Wedding Lily Letter', cat='Wedding (W)', sub='Elegant', ev='Majlis Perkahwinan', theme='Handmade letter sliding from a sealed burgundy envelope', style='Elegant, Classic, Vintage, Romantic', pal='Burgundy & Plum', cust='Burgundy & Cream',
 short='A torn-edge cream letter with ivory lilies slides out of a burgundy envelope closed with a gold wax seal.',
 full='Lily Letter brings back the feeling of receiving a real card by hand. A burgundy envelope with faint copper floral drawings and a gold wax seal holds a cream letter with hand-torn edges. Ivory lilies, buds and dried berries are tucked behind the pocket and in the corners of the letter. The couple’s initials are pressed into the seal. In the animated version the letter slides slowly out of the envelope, the lilies rise behind it and the wording is revealed page by page.',
 tags=CW+', elegant, classic, vintage, romantic, burgundy, maroon, cream, gold, envelope, letter, wax seal, initials, lily, torn paper, handmade paper, reveal animation, love letter',
 cols='Burgundy, dark wine, cream paper, parchment, antique gold, leaf green, olive', sw=[('Burgundy Envelope','#7d1828'),('Dark Wine','#3d0711'),('Cream Letter','#fbf5e4'),('Parchment','#e6dcc3'),('Wax Seal Gold','#a87c34'),('Lily Ivory','#fff6e4'),('Leaf Green','#3f5432')],
 con='A letter worth opening. The envelope gives the video a natural beginning, and the cream paper keeps all the details clear.', best='Couples who want an “open the envelope” moment, classic or vintage themes, and burgundy weddings.'),
10: dict(code='W20', name='Wedding Ivory Relief', cat='Wedding (W)', sub='Elegant', ev='Majlis Perkahwinan', theme='Embossed ivory flower wreath with doves', style='Elegant, Minimal, Classic, Luxury', pal='Champagne & Gold', cust='Ivory White',
 short='A wreath of embossed ivory flowers, leaves and two small doves surrounds the names on soft white paper.',
 full='Ivory Relief uses almost no colour, only light and shadow. A full wreath of paper-white roses, lilies, ferns and leaves looks carved into the page, with two doves resting on it and a little silver-gold in the flower centres. The names are set in warm bronze script. In the animated version the wreath builds up flower by flower around the oval, the doves fly down to it and fine white specks float past.',
 tags=CW+', elegant, minimal, classic, luxury, ivory, white, off white, champagne, bronze, embossed, relief, paper flowers, wreath, dove, monochrome, timeless, clean',
 cols='Ivory, soft white, warm stone, champagne shadow, bronze', sw=[('Soft White','#fdfbf6'),('Ivory','#f6f2e8'),('Warm Stone','#efebe2'),('Champagne Shadow','#d9cfba'),('Deep Shadow','#c8bda8'),('Bronze Text','#8a7455')],
 con='An embossed wedding card in digital form. Detail comes from depth rather than colour, so it stays quiet and lasting.', best='All-white weddings, nikah ceremonies, and couples who want something clean and expensive-looking without bright colours.'),
11: dict(code='W21', name='Wedding Nouveau Orchid', cat='Wedding (W)', sub='Floral', ev='Majlis Perkahwinan', theme='Art Nouveau gold frame with orchids and anthuriums', style='Floral, Vintage, Luxury, Elegant', pal='Burgundy & Plum', cust='Orchid Pink & Wine',
 short='A flowing gold Art Nouveau frame curves around the names, with wine anthuriums, pink orchids and wisteria.',
 full='Nouveau Orchid takes its shape from old Art Nouveau posters. A gold line frame bends inwards at the waist and rises to a gentle peak, where a small butterfly rests. Pink wisteria hangs from scrolling green stems above, while wine-red and blush anthuriums, moth orchids and dark blooms fill the lower corners. In the animated version the gold frame draws itself, the wisteria falls, the tropical flowers grow from both corners and the butterfly floats at the top.',
 tags=CW+', floral, vintage, luxury, elegant, art nouveau, gold, wine red, burgundy, pink, olive green, orchid, anthurium, wisteria, butterfly, tropical, exotic flowers, gold frame, curved frame',
 cols='Warm ivory, gold, wine red, orchid pink, blush, olive green', sw=[('Warm Ivory','#f7f3ec'),('Frame Gold','#e6c06a'),('Wine Red','#701a30'),('Dark Wine','#4b0d1f'),('Orchid Pink','#e58aa2'),('Blush','#f8d3da'),('Olive Green','#77853f')],
 con='Tropical flowers in a vintage poster frame. The long curved lines lead the eye down through the names to the flowers.', best='Couples who want unusual flowers, art or vintage lovers, and wine, pink or olive themes.'),
12: dict(code='W22', name='Wedding Rose Gate', cat='Wedding (W)', sub='Fairy Tale', ev='Majlis Perkahwinan', theme='Pink garden gates opening beneath a rose arch', style='Romantic, Illustrated, Floral, Luxe', pal='Blush & Rose', cust='Rose Pink',
 short='Ornate pink garden gates swing open beneath an arch of roses to welcome guests down a sunlit path.',
 full='Rose Gate invites guests in, quite literally. Two pink pillars with small lanterns hold up a full arch of roses in blush, rose and cream, with a pair of scrollwork gates between them. A pale path leads into soft light, and the wording appears in that glow. In the animated version the closed gates open slowly, light fills the garden, the names are written in and petals blow across the path.',
 tags=CW+', romantic, illustrated, floral, luxe, pink, blush, rose pink, cream, gate, garden gate, opening gate, rose arch, pillar, lantern, fairytale, reveal animation, garden wedding',
 cols='Rose pink, blush, cream light, deep rose, sage leaf, lantern gold', sw=[('Garden Pink','#f7c9cd'),('Blush','#fbdcdc'),('Rose','#ee95a8'),('Deep Rose','#a83f5c'),('Cream Light','#fff3ee'),('Sage Leaf','#8a9d6c'),('Lantern Gold','#ffe7a8')],
 con='A gate that opens for the guest. Everything points to the lit space in the middle, where the couple’s names appear.', best='Garden and fairytale themes, pink weddings, and couples who want a clear “wow” opening in their video.'),
13: dict(code='W23', name='Wedding Porcelain Papercut', cat='Wedding (W)', sub='Elegant', ev='Majlis Perkahwinan', theme='Layered white Moorish arches with lanterns', style='Islamic, Minimal, Elegant, Modern', pal='Champagne & Gold', cust='Porcelain White',
 short='Layered white papercut arches with small hanging lanterns and pale roses open onto a calm, clean page.',
 full='Porcelain Papercut is built from white on white. Several Moorish arches are stacked like cut paper, each casting a soft shadow on the next, against a fine geometric pattern. Three small lanterns hang from the peaks and pale paper roses rest at the base. The grey lettering is quiet and very easy to read. In the animated version the arches come forward layer by layer, as if walking through a doorway, the lanterns lower on their strings and sway, and the roses open.',
 tags=CW+', nikah, akad nikah, islamic, minimal, elegant, modern, white, porcelain, grey, papercut, paper art, moorish arch, geometric pattern, lantern, paper rose, clean, monochrome',
 cols='Porcelain white, soft white, stone shadow, warm grey, pale lantern gold', sw=[('Porcelain White','#fbfaf7'),('Pure White','#ffffff'),('Soft Grey','#efeeea'),('Stone Shadow','#d0cbc0'),('Warm Grey','#8b867c'),('Charcoal Text','#5a564f'),('Lantern Gold','#e6d6a4')],
 con='A doorway made of paper and light. The layers create depth without any strong colour, so the design feels calm and respectful.', best='Nikah and mosque ceremonies, Islamic themes, and couples who love minimal, all-white design.'),
14: dict(code='W24', name='Wedding Olive Drape Rose', cat='Wedding (W)', sub='Elegant', ev='Walimatulurus', theme='Olive velvet curtains with maroon roses', style='Classic, Elegant, Luxury, Floral', pal='Sage & Green', cust='Olive & Maroon',
 short='Olive velvet curtains part to reveal a hanging bouquet of maroon roses above the couple’s names.',
 full='Olive Drape Rose sets the stage. Heavy olive curtains with a beaded swag are tied back with gold bands and roses, opening onto textured ivory paper. A bouquet of maroon roses hangs from gold cords at the top, with more roses along the floor. In the animated version the curtains draw apart, the bouquet lowers on its cords and sways, the tie-back roses bloom and petals fall as the details appear.',
 tags=CW+', classic, elegant, luxury, floral, olive green, maroon, ivory, gold, curtain, velvet, drapery, swag, hanging flowers, rose, stage, curtain opening, reveal animation',
 cols='Olive green, dark olive, maroon, rose red, ivory, antique gold', sw=[('Olive','#6d7a45'),('Dark Olive','#474a2b'),('Light Olive','#9caa6d'),('Maroon','#7a1626'),('Rose Red','#a42437'),('Ivory Paper','#f1ede2'),('Antique Gold','#c39a4a')],
 con='The curtain rises on a new chapter. Olive and maroon are opposite colours, so the roses stand out clearly.', best='Hall receptions with a pelamin, olive or maroon outfits, and couples who want a theatrical opening.'),
15: dict(code='W25', name='Wedding Tulip Stripe', cat='Wedding (W)', sub='Floral', ev='Majlis Perkahwinan', theme='Pink stripes, scalloped sage frame and tulips', style='Pastel, Playful, Floral, Illustrated', pal='Blush & Rose', cust='Pink & Sage',
 short='Candy-pink stripes, a stitched sage scallop frame, a big satin bow and rows of pink tulips.',
 full='Tulip Stripe is cheerful and sweet. A sage green scalloped frame with white stitching sits on soft pink stripes, topped with a glossy pink bow. Pink tulips and lily of the valley line the bottom like a flower bed, and two small butterflies visit the page. The names are set in a friendly green script. In the animated version the frame pops in, the bow appears, the tulips grow up and sway, and the butterflies flutter around the wording.',
 tags=CW+', pastel, playful, floral, illustrated, coquette, pink, baby pink, sage green, stripes, scallop, bow, ribbon, tulip, lily of the valley, butterfly, cute, sweet, spring',
 cols='Candy pink, blush, rose pink, sage green, leaf green, soft white', sw=[('Candy Pink','#f9d3d8'),('Bow Pink','#f4aebc'),('Tulip Rose','#e46d8c'),('Sage Frame','#a9bd84'),('Leaf Green','#5b7a43'),('Soft White','#fff8f4'),('Blossom Yellow','#f3c75c')],
 con='A gift box from a flower shop. Stripes, stitching and a bow make it playful, while the plain centre keeps it neat.', best='Young, playful couples, coquette and pastel themes, daytime receptions and spring-style décor.'),
16: dict(code='W26', name='Wedding Maroon Olive Orchid', cat='Wedding (W)', sub='Elegant', ev='Walimatulurus', theme='Olive scallop frame with maroon orchids and a monogram', style='Elegant, Classic, Floral, Modern', pal='Burgundy & Plum', cust='Maroon & Olive',
 short='An olive scalloped frame with punched details holds a round monogram, with maroon orchids and white lilies.',
 full='Maroon Olive Orchid is a bold two-colour design. A bright olive frame with scalloped, punched edges stands on a deep maroon background with a faint geometric pattern. Maroon orchids, anthuriums and white lilies gather at opposite corners, and the couple’s initials appear in a neat round monogram above their names. In the animated version the frame opens from the centre, the corner flowers bloom, the names are written across and small petals drift through.',
 tags=CW+', elegant, classic, floral, modern, maroon, burgundy, olive green, white, scallop frame, monogram, initials, orchid, anthurium, lily, two tone, bold',
 cols='Deep maroon, wine, olive green, light olive, white, blush', sw=[('Deep Maroon','#360515'),('Orchid Maroon','#6d0f28'),('Rose Wine','#a23a56'),('Olive Frame','#83943f'),('Dark Olive','#5f7033'),('Card White','#fffdf9'),('Blush','#f4d6da')],
 con='Two strong colours and one clear monogram. The scalloped frame softens the contrast and makes the card easy to remember.', best='Couples with a maroon and olive theme, those who want their initials featured, and modern-classic receptions.'),
17: dict(code='A04', name='Aqiqah Beruang Bulan', cat='Aqiqah & Baby (A)', sub='Aqiqah', ev='Majlis Aqiqah dan Kesyukuran', theme='Teddy bear on a crescent-moon swing', style='Illustrated, Playful, Pastel, Islamic', pal='Mocha & Earth', cust='Teddy Brown & Baby Blue',
 short='A cuddly teddy bear sits on a golden crescent-moon swing among felt stars, balloons and soft clouds.',
 full='Beruang Bulan is a gentle bedtime scene for a new baby. A fluffy teddy with a baby-blue bow sits on a golden crescent moon that hangs from braided ropes. Stitched stars dangle around him, watercolour clouds float at both sides and small balloons rise beside the wording. The baby’s name is written large in a soft, rounded script. In the animated version the moon swings slowly, the stars sway on their strings, the clouds drift and tiny lights twinkle, at a calm lullaby pace.',
 tags='aqiqah, majlis aqiqah, kesyukuran, cukur jambul, marhaban, berendoi, kad aqiqah digital, digital aqiqah invitation, digital e-card, animated video invitation, baby, newborn, baby boy, illustrated, playful, pastel, islamic, teddy bear, beruang, moon, bulan, stars, clouds, balloons, brown, beige, baby blue, cute, bismillah',
 cols='Warm beige, caramel, teddy brown, moon gold, baby blue, cloud white', sw=[('Warm Beige','#e6d2b6'),('Caramel','#c69c6d'),('Teddy Brown','#8a6138'),('Dark Brown Text','#7a4a26'),('Moon Gold','#f6d991'),('Star Copper','#c67f4b'),('Baby Blue','#a9cbdd'),('Cloud White','#f8fcfe')],
 con='A lullaby turned into a card. Rounded shapes, felt textures and slow swinging movement make it warm and safe, like a nursery.', best='Aqiqah, cukur jambul and kesyukuran for a newborn, teddy or moon-themed parties. The blue accents suit a baby boy, and the brown base also works for a girl.'),
20: dict(code='A05', name='Aqiqah Arnab Reben', cat='Aqiqah & Baby (A)', sub='Aqiqah', ev='Majlis Aqiqah dan Kesyukuran', theme='Rabbit family with a pink polka-dot bow', style='Illustrated, Playful, Pastel, Romantic', pal='Pink Blossom', cust='Coquette Pink & Cream',
 short='A storybook rabbit family gathers under a big pink polka-dot bow and a soft wavy ribbon border.',
 full='Arnab Reben is a sweet coquette-style card for a baby girl. A mother rabbit carries her swaddled baby while two little rabbits stand beside her in polka-dot and floral dresses. A large pink bow sits at the top of a wavy stitched ribbon border, with a striped hot-air balloon and heart sprigs at the sides. The baby’s name is written large in a flowing script. In the animated version the bow opens, the family rises into place, the balloon floats and small hearts drift down.',
 tags='aqiqah, majlis aqiqah, kesyukuran, cukur jambul, marhaban, kad aqiqah digital, digital aqiqah invitation, digital e-card, animated video invitation, baby, newborn, baby girl, illustrated, playful, pastel, rabbit, bunny, arnab, bow, reben, polka dot, coquette, hot air balloon, hearts, pink, cream, cute, bismillah',
 cols='Blush pink, ribbon pink, rose, cream, mint, rabbit brown', sw=[('Blush Background','#f9dcde'),('Ribbon Pink','#f9d3d5'),('Bow Pink','#f1acb8'),('Rose Text','#a95a6b'),('Mauve Brown Text','#7d5058'),('Cream','#fffaf3'),('Mint','#c3dacb'),('Powder Blush','#fde2e5')],
 con='A little rabbit family under one ribbon. The wavy border and polka-dot bow give a coquette look, and the mother holding her baby tells the story of the day.', best='Aqiqah, cukur jambul and kesyukuran for a baby girl, and families who like bow, coquette or bunny themes.'),
21: dict(code='A06', name='Aqiqah Langsir Lilac', cat='Aqiqah & Baby (A)', sub='Aqiqah', ev='Majlis Aqiqah dan Kesyukuran', theme='Nursery window with lilac drapes, jasmine vines and rabbits', style='Illustrated, Floral, Pastel, Playful', pal='Lilac & Blush', cust='Lilac, Blush & Pastel Stripes',
 short='Lilac drapes and jasmine vines frame a blush panel, with a rabbit and baby blocks on striped wallpaper.',
 full='Langsir Lilac looks like a pretty nursery window. Pastel striped wallpaper sits behind a blush panel with a gold line, topped by a small flower wreath and draped with lilac fabric. Jasmine vines climb down both sides to a garland of roses and blossoms. A rabbit in a floral dress stands at one side, and a baby rabbit sits on a tower of letter blocks at the other. In the animated version the drapes close in from both sides, the vines grow, and the blocks drop into place one by one.',
 tags='aqiqah, majlis aqiqah, kesyukuran, cukur jambul, marhaban, kad aqiqah digital, digital aqiqah invitation, digital e-card, animated video invitation, baby, newborn, baby girl, illustrated, floral, pastel, playful, rabbit, bunny, arnab, lilac, langsir, drapes, jasmine, roses, baby blocks, stripes, vintage nursery, blush, bismillah',
 cols='Lilac, blush pink, cream, antique gold, leaf green, pastel blue, plum text', sw=[('Lilac Drape','#d5c0de'),('Deep Lilac','#a98cb8'),('Blush Panel','#fbe3e3'),('Cream Wallpaper','#fffaf5'),('Antique Gold','#c9b26a'),('Leaf Green','#8a9d5e'),('Pastel Blue','#d5e3ee'),('Plum Text','#94607a')],
 con='A vintage nursery corner. Fabric, wallpaper stripes and climbing flowers make it soft and dressed up, and the toy blocks keep it playful.', best='Aqiqah and kesyukuran for a baby girl, garden or vintage-nursery themes, and families who want something cute but still elegant.'),
22: dict(code='A07', name='Aqiqah Belon Pastel', cat='Aqiqah & Baby (A)', sub='Aqiqah', ev='Majlis Aqiqah dan Kesyukuran', theme='Rabbit in a hot-air balloon with pastel balloons', style='Illustrated, Playful, Pastel', pal='Pastel Rainbow', cust='Sky Blue & Pastel Rainbow',
 short='A little rabbit rides in a striped hot-air balloon above pastel clouds, bunting and party balloons.',
 full='Belon Pastel is a bright and happy card that works for a boy or a girl. A small rabbit peeks out of the basket of a striped hot-air balloon, with bunting across the sky, soft watercolour clouds and bunches of pastel balloons in the corners. Two rabbits stand on the clouds below. The baby’s name is set in a round, friendly font that is easy to read. In the animated version a crowd of balloons floats up to open the scene, then the hot-air balloon rises and small balloons keep drifting by.',
 tags='aqiqah, majlis aqiqah, kesyukuran, cukur jambul, marhaban, kad aqiqah digital, digital aqiqah invitation, digital e-card, animated video invitation, baby, newborn, baby boy, baby girl, unisex, illustrated, playful, pastel, rabbit, bunny, arnab, balloons, belon, hot air balloon, clouds, bunting, sky blue, rainbow, cute, bismillah',
 cols='Sky blue, soft peach, balloon pink, butter yellow, mint, lavender, teal text', sw=[('Sky Blue','#cfe6f0'),('Peach Cream','#fdf4ea'),('Balloon Pink','#f4b6c2'),('Butter Yellow','#f8dc9a'),('Mint','#a9dcd4'),('Lavender','#d3bfe6'),('Teal Text','#4c8494'),('Rose Text','#c0697c')],
 con='The first big adventure. Rising balloons and an open sky stand for hope and gratitude for a new life, in colours that suit any baby.', best='Aqiqah and kesyukuran for boys, girls or twins, balloon or sky themes, and families who prefer bright, unisex colours.'),
}
def one(n):
    d = D[n]; blk = re.search(rf"^  D\[{n}\] =.*?(?=^  D\[\d+\] =|\Z)", src, re.S | re.M).group(0)
    miss = [h for _, h in d['sw'] if h not in blk]; assert not miss, (n, miss)
    lang = 'Bahasa Melayu (with Arabic Bismillah)'
    sw = '\n'.join(f'| {a} | {h.upper()} |' for a, h in d['sw'])
    return f"""## Design {n}: {d['name']}

### A. Design Details

1. **Category:** {d['cat']}
2. **Sub-category:** {d['sub']}
3. **Design code (suggestion, please confirm):** {d['code']}
4. **Design name:** {d['name']}
5. **Event type:** {d['ev']}
6. **Theme:** {d['theme']}
7. **Short description (on cards):** {d['short']}
8. **Full description:** {d['full']}
9. **Tags:** {d['tags']}
10. **Language:** {lang}

Website filters: **Design style** {d['style']} · **Colour palette** {d['pal']}

### B. Colours

11. **Colour palette:** {d['cols']}
12. **Colour name customers choose:** {d['cust']}
13. **Colour swatches:**

| Colour name | HEX |
|---|---|
{sw}

### C. Design Summary

14. **Design concept:** {d['con']}
15. **Best suited for:** {d['best']}
"""
head = """# Paperless Studio: Design Information (Designs 1–17 and 20–22)

For the admin dashboard only. None of this appears on the invitation artwork.

- **Design codes are suggestions.** They continue after W01–W11, E01–E07 and A01–A03. Check that each one is still free in your admin before you save it. Do not change the code of a design that is already published.
- **Names and dates** on the artwork are samples. Text in [square brackets] is a placeholder for the customer's real details.
- **Sub-category, design style and colour palette** use names already found in the website's design data.

| Files | Suggested code | Design name | Event | Customer colour |
|---|---|---|---|---|
""" + '\n'.join(f"| Design{n}_* | {d['code']} | {d['name']} | {d['ev']} | {d['cust']} |" for n, d in D.items()) + '\n\n---\n\n'
(OUT/'Design_Information.md').write_text(head + '\n---\n\n'.join(one(n) for n in D))
(OUT/'info').mkdir(exist_ok=True)
for n in D: (OUT/f'info/Design{n}_Information.md').write_text(one(n))
for n in D: assert len([t for t in D[n]['tags'].split(', ')]) == len(set(D[n]['tags'].split(', '))), n
print('ok', len(D), {n: len(D[n]['short']) for n in D})
