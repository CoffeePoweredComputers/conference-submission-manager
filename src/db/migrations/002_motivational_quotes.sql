CREATE TABLE motivational_quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  attribution TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Writing quotes
INSERT INTO motivational_quotes (text, attribution) VALUES ('You can always edit a bad page. You can''t edit a blank page.', 'Jodi Picoult');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The first draft is just you telling yourself the story.', 'Terry Pratchett');
INSERT INTO motivational_quotes (text, attribution) VALUES ('There is no greater agony than bearing an untold story inside you.', 'Maya Angelou');
INSERT INTO motivational_quotes (text, attribution) VALUES ('If there''s a book that you want to read, but it hasn''t been written yet, then you must write it.', 'Toni Morrison');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Start writing, no matter what. The water does not flow until the faucet is turned on.', 'Louis L''Amour');
INSERT INTO motivational_quotes (text, attribution) VALUES ('You don''t write because you want to say something, you write because you have something to say.', 'F. Scott Fitzgerald');
INSERT INTO motivational_quotes (text, attribution) VALUES ('I write to discover what I know.', 'Flannery O''Connor');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The road to hell is paved with adverbs.', 'Stephen King');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Easy reading is damn hard writing.', 'Nathaniel Hawthorne');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The scariest moment is always just before you start.', 'Stephen King');
INSERT INTO motivational_quotes (text, attribution) VALUES ('There are three rules for writing a novel. Unfortunately, no one knows what they are.', 'W. Somerset Maugham');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Writing is an exploration. You start from nothing and learn as you go.', 'E. L. Doctorow');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Don''t tell me the moon is shining; show me the glint of light on broken glass.', 'Anton Chekhov');
INSERT INTO motivational_quotes (text, attribution) VALUES ('A writer is someone for whom writing is more difficult than it is for other people.', 'Thomas Mann');
INSERT INTO motivational_quotes (text, attribution) VALUES ('There is nothing to writing. All you do is sit down at a typewriter and bleed.', 'Ernest Hemingway');
INSERT INTO motivational_quotes (text, attribution) VALUES ('You must stay drunk on writing so reality cannot destroy you.', 'Ray Bradbury');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The difference between the almost right word and the right word is really a large matter — it''s the difference between the lightning bug and the lightning.', 'Mark Twain');
INSERT INTO motivational_quotes (text, attribution) VALUES ('One day I will find the right words, and they will be simple.', 'Jack Kerouac');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The best time for planning a book is while you''re doing the dishes.', 'Agatha Christie');
INSERT INTO motivational_quotes (text, attribution) VALUES ('We are all apprentices in a craft where no one ever becomes a master.', 'Ernest Hemingway');
INSERT INTO motivational_quotes (text, attribution) VALUES ('All good writing is swimming under water and holding your breath.', 'F. Scott Fitzgerald');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The most valuable of all talents is that of never using two words when one will do.', 'Thomas Jefferson');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Cut out all these exclamation points. An exclamation point is like laughing at your own joke.', 'F. Scott Fitzgerald');
INSERT INTO motivational_quotes (text, attribution) VALUES ('I hate writing, I love having written.', 'Dorothy Parker');
INSERT INTO motivational_quotes (text, attribution) VALUES ('You can make anything by writing.', 'C.S. Lewis');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Write drunk, edit sober.', 'Ernest Hemingway (attributed but debated)');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Substitute ''damn'' every time you''re inclined to write ''very;'' your editor will delete it and the writing will be just as it should be.', 'Mark Twain');
INSERT INTO motivational_quotes (text, attribution) VALUES ('You should write because you love the shape of stories and sentences and the creation of different words on a page.', 'Annie Proulx');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The true alchemists do not change lead into gold; they change the world into words.', 'William H. Gass');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Write what should not be forgotten.', 'Isabel Allende');
INSERT INTO motivational_quotes (text, attribution) VALUES ('I can shake off everything as I write; my sorrows disappear, my courage is reborn.', 'Anne Frank');
INSERT INTO motivational_quotes (text, attribution) VALUES ('No tears in the writer, no tears in the reader. No surprise in the writer, no surprise in the reader.', 'Robert Frost');
INSERT INTO motivational_quotes (text, attribution) VALUES ('You fail only if you stop writing.', 'Ray Bradbury');
INSERT INTO motivational_quotes (text, attribution) VALUES ('A word after a word after a word is power.', 'Margaret Atwood');
INSERT INTO motivational_quotes (text, attribution) VALUES ('What is written without effort is in general read without pleasure.', 'Samuel Johnson');
INSERT INTO motivational_quotes (text, attribution) VALUES ('I write for the same reason I breathe — because if I didn''t, I would die.', 'Isaac Asimov');
INSERT INTO motivational_quotes (text, attribution) VALUES ('A writer is a world trapped in a person.', 'Victor Hugo');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Don''t bend; don''t water it down; don''t try to make it logical; don''t edit your own soul according to the fashion. Rather, follow your most intense obsessions mercilessly.', 'Franz Kafka');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Writing is the only thing that, when I do it, I don''t feel I should be doing something else.', 'Gloria Steinem');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Close the door. Write with no one looking over your shoulder. Don''t try to figure out what other people want to hear from you; figure out what you have to say.', 'Barbara Kingsolver');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The writer must believe that what he is doing is the most important thing in the world. And he must hold to this illusion even when he knows it is not true.', 'John Steinbeck');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Writing a book is a horrible, exhausting struggle, like a long bout of some painful illness. One would never undertake such a thing if one were not driven on by some demon whom one can neither resist nor understand.', 'George Orwell');
INSERT INTO motivational_quotes (text, attribution) VALUES ('I''m writing a book. I''ve got the page numbers done.', 'Steven Wright');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Half my life is an act of revision.', 'John Irving');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Good fiction''s job is to comfort the disturbed and disturb the comfortable.', 'David Foster Wallace');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The greatest part of a writer''s time is spent in reading, in order to write.', 'Samuel Johnson');
INSERT INTO motivational_quotes (text, attribution) VALUES ('To produce a mighty book, you must choose a mighty theme.', 'Herman Melville');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The purpose of a writer is to keep civilization from destroying itself.', 'Albert Camus');
INSERT INTO motivational_quotes (text, attribution) VALUES ('I have no taste for either poverty or honest labor, so writing is the only recourse left for me.', 'Hunter S. Thompson');

-- Research/science quotes
INSERT INTO motivational_quotes (text, attribution) VALUES ('Research is formalized curiosity. It is poking and prying with a purpose.', 'Zora Neale Hurston');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Research is what I''m doing when I don''t know what I''m doing.', 'Wernher von Braun');
INSERT INTO motivational_quotes (text, attribution) VALUES ('If we knew what we were doing, it would not be called research, would it?', 'Albert Einstein');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Research means that you don''t know, but are willing to find out.', 'Charles F. Kettering');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Research is creating new knowledge.', 'Neil Armstrong');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Research is seeing what everybody else has seen and thinking what nobody else has thought.', 'Albert Szent-Györgyi');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The first principle is that you must not fool yourself – and you are the easiest person to fool.', 'Richard P. Feynman');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Science is a way of thinking much more than it is a body of knowledge.', 'Carl Sagan');
INSERT INTO motivational_quotes (text, attribution) VALUES ('We must have perseverance and above all confidence in ourselves.', 'Marie Curie');
INSERT INTO motivational_quotes (text, attribution) VALUES ('I have not failed. I''ve just found 10,000 ways that won''t work.', 'Thomas A. Edison');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The future belongs to those who believe in the beauty of their dreams.', 'Eleanor Roosevelt');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Intellectual growth should commence at birth and cease only at death.', 'Albert Einstein');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Somewhere, something incredible is waiting to be known.', 'Carl Sagan');
INSERT INTO motivational_quotes (text, attribution) VALUES ('No research without action, no action without research.', 'Kurt Lewin');
INSERT INTO motivational_quotes (text, attribution) VALUES ('Nothing in life is to be feared, it is only to be understood. Now is the time to understand more, so that we may fear less.', 'Marie Curie');
INSERT INTO motivational_quotes (text, attribution) VALUES ('If I have seen further it is by standing on the shoulders of Giants.', 'Isaac Newton');
INSERT INTO motivational_quotes (text, attribution) VALUES ('In the fields of observation chance favors only the prepared mind.', 'Louis Pasteur');
INSERT INTO motivational_quotes (text, attribution) VALUES ('The important thing is not to stop questioning. Curiosity has its own reason for existing.', 'Albert Einstein');
