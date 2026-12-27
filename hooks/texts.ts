// What the pane says. The code names each text in English; the languages below are
// built in, and any other is made once by the model (register.tsx) and kept.

const COLUMNS = ['pl', 'de', 'es', 'fr', 'it', 'pt', 'uk'] as const
type Row = readonly [pl: string, de: string, es: string, fr: string, it: string, pt: string, uk: string]
const rows = <K extends string>(all: Record<K, Row>) => all

const TEXTS = rows({
  Notes: ['Notatki', 'Notizen', 'Notas', 'Notes', 'Note', 'Notas', 'Нотатки'],
  'Open the notes pane': ['Otwórz panel z notatkami', 'Notizbereich öffnen', 'Abrir el panel de notas', 'Ouvrir le panneau de notes', 'Apri il pannello delle note', 'Abrir o painel de notas', 'Відкрити панель нотаток'],
  'Notes opened.': ['Otwarto notatki.', 'Notizen geöffnet.', 'Notas abiertas.', 'Notes ouvertes.', 'Note aperte.', 'Notas abertas.', 'Нотатки відкрито.'],
  'New note': ['Nowa notatka', 'Neue Notiz', 'Nueva nota', 'Nouvelle note', 'Nuova nota', 'Nova nota', 'Нова нотатка'],
  'First note': ['Pierwsza notatka', 'Erste Notiz', 'Primera nota', 'Première note', 'Prima nota', 'Primeira nota', 'Перша нотатка'],
  'Click and write...': ['Kliknij i pisz...', 'Klicken und schreiben...', 'Haz clic y escribe...', 'Cliquez et écrivez...', 'Clicca e scrivi...', 'Clique e escreva...', 'Клацніть і пишіть...'],
  'Write here...': ['Pisz tutaj...', 'Hier schreiben...', 'Escribe aquí...', 'Écrivez ici...', 'Scrivi qui...', 'Escreva aqui...', 'Пишіть тут...'],
  'new line': ['nowa linia', 'neue Zeile', 'nueva línea', 'nouvelle ligne', 'nuova riga', 'nova linha', 'новий рядок'],
  'List of notes': ['Lista notatek', 'Notizliste', 'Lista de notas', 'Liste des notes', 'Elenco delle note', 'Lista de notas', 'Список нотаток'],
  '+ New': ['+ Nowa', '+ Neu', '+ Nueva', '+ Nouvelle', '+ Nuova', '+ Nova', '+ Нова'],
  Global: ['Globalna', 'Global', 'Global', 'Globale', 'Globale', 'Global', 'Глобальна'],
  'Only here': ['Tylko tutaj', 'Nur hier', 'Solo aquí', 'Ici seulement', 'Solo qui', 'Só aqui', 'Лише тут'],
  'This note now appears only in this conversation.': ['Notatkę widać teraz tylko w tej rozmowie.', 'Diese Notiz ist jetzt nur in dieser Unterhaltung sichtbar.', 'Esta nota ahora solo se ve en esta conversación.', 'Cette note n’est plus visible que dans cette conversation.', 'Ora questa nota è visibile solo in questa conversazione.', 'Esta nota agora só aparece nesta conversa.', 'Тепер цю нотатку видно лише в цій розмові.'],
  'This note now appears in every conversation.': ['Notatkę widać teraz w każdej rozmowie.', 'Diese Notiz ist jetzt in jeder Unterhaltung sichtbar.', 'Esta nota ahora se ve en todas las conversaciones.', 'Cette note est maintenant visible dans toutes les conversations.', 'Ora questa nota è visibile in ogni conversazione.', 'Esta nota agora aparece em todas as conversas.', 'Тепер цю нотатку видно в кожній розмові.'],
  Options: ['Opcje', 'Optionen', 'Opciones', 'Options', 'Opzioni', 'Opções', 'Параметри'],
  'Hide options': ['Ukryj opcje', 'Optionen ausblenden', 'Ocultar opciones', 'Masquer les options', 'Nascondi opzioni', 'Ocultar opções', 'Сховати параметри'],
  Help: ['Pomoc', 'Hilfe', 'Ayuda', 'Aide', 'Aiuto', 'Ajuda', 'Довідка'],
  'Hide help': ['Ukryj pomoc', 'Hilfe ausblenden', 'Ocultar ayuda', 'Masquer l’aide', 'Nascondi aiuto', 'Ocultar ajuda', 'Сховати довідку'],
  Delete: ['Usuń', 'Löschen', 'Eliminar', 'Supprimer', 'Elimina', 'Excluir', 'Видалити'],
  Cancel: ['Anuluj', 'Abbrechen', 'Cancelar', 'Annuler', 'Annulla', 'Cancelar', 'Скасувати'],
  'Delete for good?': ['Usunąć na zawsze?', 'Endgültig löschen?', '¿Eliminar definitivamente?', 'Supprimer définitivement ?', 'Eliminare definitivamente?', 'Excluir para sempre?', 'Видалити назавжди?'],
  'Send to chat': ['Wyślij do czatu', 'An Chat senden', 'Enviar al chat', 'Envoyer dans le chat', 'Invia alla chat', 'Enviar para o chat', 'Надіслати в чат'],
  '“Send to chat” was pressed': ['Naciśnięto „Wyślij do czatu”', '„An Chat senden“ wurde gedrückt', 'Se pulsó «Enviar al chat»', 'Clic sur « Envoyer dans le chat »', 'È stato premuto «Invia alla chat»', '“Enviar para o chat” foi pressionado', 'Натиснуто «Надіслати в чат»'],
  'The note is empty.': ['Notatka jest pusta.', 'Die Notiz ist leer.', 'La nota está vacía.', 'La note est vide.', 'La nota è vuota.', 'A nota está vazia.', 'Нотатка порожня.'],
  'The note could not be sent.': ['Nie udało się wysłać notatki.', 'Die Notiz konnte nicht gesendet werden.', 'No se pudo enviar la nota.', 'Impossible d’envoyer la note.', 'Impossibile inviare la nota.', 'Não foi possível enviar a nota.', 'Не вдалося надіслати нотатку.'],
  'Sent. If Claude is working, the note waits its turn.': ['Wysłano. Jeśli Claude pracuje, notatka poczeka na swoją kolej.', 'Gesendet. Wenn Claude gerade arbeitet, wartet die Notiz, bis sie an der Reihe ist.', 'Enviada. Si Claude está trabajando, la nota espera su turno.', 'Envoyée. Si Claude travaille, la note attend son tour.', 'Inviata. Se Claude sta lavorando, la nota aspetta il suo turno.', 'Enviada. Se o Claude estiver trabalhando, a nota espera a vez dela.', 'Надіслано. Якщо Claude працює, нотатка чекатиме своєї черги.'],
  'Could not copy.': ['Nie udało się skopiować.', 'Kopieren nicht möglich.', 'No se pudo copiar.', 'Impossible de copier.', 'Impossibile copiare.', 'Não foi possível copiar.', 'Не вдалося скопіювати.'],
  'Could not read the clipboard.': ['Nie udało się odczytać schowka.', 'Zwischenablage konnte nicht gelesen werden.', 'No se pudo leer el portapapeles.', 'Impossible de lire le presse-papiers.', 'Impossibile leggere gli appunti.', 'Não foi possível ler a área de transferência.', 'Не вдалося прочитати буфер обміну.'],
  'Maximum characters per note:': ['Maks. liczba znaków w notatce:', 'Höchstzahl der Zeichen pro Notiz:', 'Máximo de caracteres por nota:', 'Nombre maximal de caractères par note :', 'Numero massimo di caratteri per nota:', 'Máximo de caracteres por nota:', 'Максимум символів у нотатці:'],
  Size: ['Wielkość', 'Größe', 'Tamaño', 'Taille', 'Dimensione', 'Tamanho', 'Розмір'],
  Smaller: ['Mniejsza', 'Kleiner', 'Más pequeño', 'Plus petite', 'Più piccola', 'Menor', 'Менший'],
  Larger: ['Większa', 'Größer', 'Más grande', 'Plus grande', 'Più grande', 'Maior', 'Більший'],
  Small: ['Mała', 'Klein', 'Pequeño', 'Petite', 'Piccola', 'Pequeno', 'Малий'],
  Normal: ['Normalna', 'Normal', 'Normal', 'Normale', 'Normale', 'Normal', 'Звичайний'],
  Large: ['Duża', 'Groß', 'Grande', 'Grande', 'Grande', 'Grande', 'Великий'],
  'Very large': ['Bardzo duża', 'Sehr groß', 'Muy grande', 'Très grande', 'Molto grande', 'Muito grande', 'Дуже великий'],
  'Line spacing': ['Odstępy między liniami', 'Zeilenabstand', 'Interlineado', 'Interligne', 'Interlinea', 'Espaçamento entre linhas', 'Міжрядковий інтервал'],
  Regular: ['Zwykłe', 'Normal', 'Normal', 'Normal', 'Normale', 'Normal', 'Звичайний'],
  Wider: ['Większe', 'Größer', 'Mayor', 'Plus grand', 'Maggiore', 'Maior', 'Більший'],
  'Title color': ['Kolor tytułu', 'Titelfarbe', 'Color del título', 'Couleur du titre', 'Colore del titolo', 'Cor do título', 'Колір заголовка'],
  plain: ['zwykły', 'normal', 'normal', 'normale', 'normale', 'normal', 'звичайний'],
  blue: ['niebieski', 'blau', 'azul', 'bleu', 'blu', 'azul', 'синій'],
  green: ['zielony', 'grün', 'verde', 'vert', 'verde', 'verde', 'зелений'],
  orange: ['pomarańczowy', 'orange', 'naranja', 'orange', 'arancione', 'laranja', 'помаранчевий'],
  purple: ['fioletowy', 'violett', 'morado', 'violet', 'viola', 'roxo', 'фіолетовий'],
  Language: ['Język', 'Sprache', 'Idioma', 'Langue', 'Lingua', 'Idioma', 'Мова'],
  'Another language, e.g. Nederlands': ['Inny język, np. Nederlands', 'Andere Sprache, z. B. Nederlands', 'Otro idioma, p. ej. Nederlands', 'Autre langue, p. ex. Nederlands', 'Altra lingua, ad es. Nederlands', 'Outro idioma, ex.: Nederlands', 'Інша мова, напр. Nederlands'],
  translate: ['przetłumacz', 'übersetzen', 'traducir', 'traduire', 'traduci', 'traduzir', 'перекласти'],
  'Translate this pane into your language?': ['Przetłumaczyć ten panel na Twój język?', 'Diesen Bereich in deine Sprache übersetzen?', '¿Traducir este panel a tu idioma?', 'Traduire ce panneau dans votre langue ?', 'Tradurre questo pannello nella tua lingua?', 'Traduzir este painel para o seu idioma?', 'Перекласти цю панель вашою мовою?'],
  Translate: ['Przetłumacz', 'Übersetzen', 'Traducir', 'Traduire', 'Traduci', 'Traduzir', 'Перекласти'],
  'Keep English': ['Zostaw angielski', 'Englisch beibehalten', 'Dejar en inglés', 'Garder l’anglais', 'Mantieni l’inglese', 'Manter em inglês', 'Залишити англійську'],
  'Translating, this takes a moment…': ['Tłumaczę, to potrwa chwilę…', 'Wird übersetzt, einen Moment…', 'Traduciendo, tardará un momento…', 'Traduction en cours, un instant…', 'Traduzione in corso, un momento…', 'Traduzindo, só um momento…', 'Перекладаю, це займе хвилинку…'],
  'Could not translate. Please try again.': ['Nie udało się przetłumaczyć. Spróbuj ponownie.', 'Übersetzung fehlgeschlagen. Bitte versuche es erneut.', 'No se pudo traducir. Inténtalo de nuevo.', 'La traduction a échoué. Réessayez.', 'Traduzione non riuscita. Riprova.', 'Não foi possível traduzir. Tente novamente.', 'Не вдалося перекласти. Спробуйте ще раз.'],
  '- or 1.': ['- lub 1.', '- oder 1.', '- o 1.', '- ou 1.', '- o 1.', '- ou 1.', '- або 1.'],
  'at the start of a line begins a list': ['na początku linii zaczyna listę', 'am Zeilenanfang beginnt eine Liste', 'al inicio de una línea empieza una lista', 'en début de ligne commence une liste', 'a inizio riga comincia un elenco', 'no início da linha começa uma lista', 'на початку рядка починає список'],
  'next item; on an empty one, ends the list': ['kolejny punkt; na pustym kończy listę', 'nächster Punkt; bei leerem Punkt endet die Liste', 'siguiente punto; en uno vacío, termina la lista', 'élément suivant ; sur un élément vide, fin de la liste', 'punto successivo; su uno vuoto, fine elenco', 'próximo item; em um vazio, encerra a lista', 'наступний пункт; на порожньому завершує список'],
  'make an item or a sub-item': ['utwórz punkt lub podpunkt', 'Punkt oder Unterpunkt anlegen', 'crear un punto o subpunto', 'créer un élément ou un sous-élément', 'crea un punto o un sottopunto', 'criar um item ou subitem', 'створити пункт або підпункт'],
  'go back one level': ['cofnij o jeden poziom', 'eine Ebene zurück', 'retroceder un nivel', 'remonter d’un niveau', 'torna indietro di un livello', 'voltar um nível', 'повернутися на рівень вище'],
  'Where a note appears': ['Gdzie widać notatkę', 'Wo eine Notiz sichtbar ist', 'Dónde se ve una nota', 'Où une note est visible', 'Dove si vede una nota', 'Onde a nota aparece', 'Де видно нотатку'],
  'in every conversation; click to change': ['w każdej rozmowie; kliknij, żeby zmienić', 'in jeder Unterhaltung; zum Ändern klicken', 'en todas las conversaciones; haz clic para cambiar', 'dans toutes les conversations ; cliquez pour changer', 'in ogni conversazione; clicca per cambiare', 'em todas as conversas; clique para mudar', 'у кожній розмові; клацніть, щоб змінити'],
  'only in the conversation where you chose it': ['tylko w tej, w której to wybrano', 'nur dort, wo es ausgewählt wurde', 'solo en aquella donde se eligió', 'seulement dans celle où ce choix a été fait', 'solo in quella in cui è stato scelto', 'só naquela em que isso foi escolhido', 'лише в тій, де це вибрано'],
  Shortcuts: ['Skróty', 'Tastenkürzel', 'Atajos', 'Raccourcis', 'Scorciatoie', 'Atalhos', 'Сполучення клавіш'],
  'undo / redo': ['cofnij / ponów', 'rückgängig / wiederholen', 'deshacer / rehacer', 'annuler / rétablir', 'annulla / ripeti', 'desfazer / refazer', 'скасувати / повторити'],
  'copy / cut / paste': ['kopiuj / wytnij / wklej', 'kopieren / ausschneiden / einfügen', 'copiar / cortar / pegar', 'copier / couper / coller', 'copia / taglia / incolla', 'copiar / recortar / colar', 'копіювати / вирізати / вставити'],
  'select all': ['zaznacz wszystko', 'alles auswählen', 'seleccionar todo', 'tout sélectionner', 'seleziona tutto', 'selecionar tudo', 'вибрати все'],
  'scroll a page': ['przewiń o stronę', 'um eine Seite scrollen', 'desplazarse una página', 'défiler d’une page', 'scorri di una pagina', 'rolar uma página', 'прокрутити на сторінку'],
  'stop editing': ['zakończ pisanie', 'Schreiben beenden', 'dejar de escribir', 'arrêter d’écrire', 'termina la modifica', 'parar de escrever', 'завершити редагування'],
  'type it in the chat to open this pane': ['wpisane w czacie otwiera ten panel', 'im Chat eingeben, um diesen Bereich zu öffnen', 'escrito en el chat, abre este panel', 'tapé dans le chat, ouvre ce panneau', 'scritto nella chat, apre questo pannello', 'digitado no chat, abre este painel', 'введене в чаті відкриває цю панель'],
  'Simple text field': ['Proste pole tekstowe', 'Einfaches Textfeld', 'Campo de texto simple', 'Champ de texte simple', 'Campo di testo semplice', 'Campo de texto simples', 'Просте текстове поле'],
  On: ['Włączone', 'Ein', 'Activado', 'Activé', 'Attivato', 'Ativado', 'Увімкнено'],
  Off: ['Wyłączone', 'Aus', 'Desactivado', 'Désactivé', 'Disattivato', 'Desativado', 'Вимкнено'],
  'For Chinese, Japanese and Korean, or when accents do not come out right.': ['Do pisania po chińsku, japońsku i koreańsku albo gdy znaki z akcentem wychodzą źle.', 'Für Chinesisch, Japanisch und Koreanisch oder wenn Akzente nicht richtig erscheinen.', 'Para chino, japonés y coreano, o si los acentos no salen bien.', 'Pour le chinois, le japonais et le coréen, ou si les accents ne passent pas.', 'Per cinese, giapponese e coreano, o se gli accenti non escono bene.', 'Para chinês, japonês e coreano, ou quando os acentos não saem certos.', 'Для китайської, японської та корейської або коли літери з діакритичними знаками вводяться неправильно.'],
  'Could not save. Delete some old notes and empty the trash.': ['Nie udało się zapisać. Usuń stare notatki i opróżnij kosz.', 'Speichern nicht möglich. Lösche alte Notizen und leere den Papierkorb.', 'No se pudo guardar. Elimina notas antiguas y vacía la papelera.', 'Impossible d’enregistrer. Supprimez d’anciennes notes et videz la corbeille.', 'Impossibile salvare. Elimina qualche vecchia nota e svuota il cestino.', 'Não foi possível salvar. Exclua notas antigas e esvazie a lixeira.', 'Не вдалося зберегти. Видаліть старі нотатки й очистьте кошик.'],
  Project: ['Projekt', 'Projekt', 'Proyecto', 'Projet', 'Progetto', 'Projeto', 'Проєкт'],
  'This note now appears in every conversation in this project.': ['Notatkę widać teraz w każdej rozmowie w tym projekcie.', 'Diese Notiz ist jetzt in jeder Unterhaltung dieses Projekts sichtbar.', 'Esta nota ahora se ve en todas las conversaciones de este proyecto.', 'Cette note est maintenant visible dans toutes les conversations de ce projet.', 'Ora questa nota è visibile in ogni conversazione di questo progetto.', 'Esta nota agora aparece em todas as conversas deste projeto.', 'Тепер цю нотатку видно в кожній розмові цього проєкту.'],
  'in every conversation in this project folder': ['w każdej rozmowie w folderze tego projektu', 'in jeder Unterhaltung in diesem Projektordner', 'en todas las conversaciones de esta carpeta de proyecto', 'dans toutes les conversations de ce dossier de projet', 'in ogni conversazione in questa cartella di progetto', 'em todas as conversas desta pasta de projeto', 'у кожній розмові в теці цього проєкту'],
  'Search notes': ['Szukaj w notatkach', 'Notizen durchsuchen', 'Buscar en las notas', 'Rechercher dans les notes', 'Cerca nelle note', 'Pesquisar nas notas', 'Шукати в нотатках'],
  open: ['otwórz', 'öffnen', 'abrir', 'ouvrir', 'apri', 'abrir', 'відкрити'],
  'Nothing found.': ['Nic nie znaleziono.', 'Nichts gefunden.', 'No se encontró nada.', 'Aucun résultat.', 'Nessun risultato.', 'Nada encontrado.', 'Нічого не знайдено.'],
  'Not shown:': ['Niewidoczne:', 'Nicht angezeigt:', 'Sin mostrar:', 'Non affichées :', 'Non mostrate:', 'Não exibidas:', 'Не показано:'],
  Pin: ['Przypnij', 'Anheften', 'Fijar', 'Épingler', 'Fissa', 'Fixar', 'Закріпити'],
  Unpin: ['Odepnij', 'Lösen', 'Dejar de fijar', 'Désépingler', 'Non fissare più', 'Desafixar', 'Відкріпити'],
  Trash: ['Kosz', 'Papierkorb', 'Papelera', 'Corbeille', 'Cestino', 'Lixeira', 'Кошик'],
  Close: ['Zamknij', 'Schließen', 'Cerrar', 'Fermer', 'Chiudi', 'Fechar', 'Закрити'],
  Restore: ['Przywróć', 'Wiederherstellen', 'Restaurar', 'Restaurer', 'Ripristina', 'Restaurar', 'Відновити'],
  'Delete for good': ['Usuń na zawsze', 'Endgültig löschen', 'Eliminar definitivamente', 'Supprimer définitivement', 'Elimina definitivamente', 'Excluir para sempre', 'Видалити назавжди'],
  'Empty trash': ['Opróżnij kosz', 'Papierkorb leeren', 'Vaciar papelera', 'Vider la corbeille', 'Svuota cestino', 'Esvaziar lixeira', 'Очистити кошик'],
  'The trash is empty.': ['Kosz jest pusty.', 'Der Papierkorb ist leer.', 'La papelera está vacía.', 'La corbeille est vide.', 'Il cestino è vuoto.', 'A lixeira está vazia.', 'Кошик порожній.'],
  'Deleted notes stay here for 30 days.': ['Usunięte notatki zostają tu przez 30 dni.', 'Gelöschte Notizen bleiben 30 Tage hier.', 'Las notas eliminadas se quedan aquí 30 días.', 'Les notes supprimées restent ici 30 jours.', 'Le note eliminate restano qui per 30 giorni.', 'As notas excluídas ficam aqui por 30 dias.', 'Видалені нотатки зберігаються тут 30 днів.'],
  'Moved to the trash for 30 days.': ['Przeniesiono do kosza na 30 dni.', 'Für 30 Tage in den Papierkorb verschoben.', 'Movida a la papelera durante 30 días.', 'Placée dans la corbeille pour 30 jours.', 'Spostata nel cestino per 30 giorni.', 'Movida para a lixeira por 30 dias.', 'Переміщено до кошика на 30 днів.'],
  'Color on the list': ['Kolor na liście', 'Farbe in der Liste', 'Color en la lista', 'Couleur dans la liste', 'Colore nell’elenco', 'Cor na lista', 'Колір у списку'],
  'Send selection': ['Wyślij zaznaczenie', 'Auswahl senden', 'Enviar selección', 'Envoyer la sélection', 'Invia selezione', 'Enviar seleção', 'Надіслати виділене'],
  'Add to notes': ['Dodaj do notatek', 'Zu den Notizen hinzufügen', 'Añadir a las notas', 'Ajouter aux notes', 'Aggiungi alle note', 'Adicionar às notas', 'Додати до нотаток'],
  'Added to the note:': ['Dodano do notatki:', 'Zur Notiz hinzugefügt:', 'Añadido a la nota:', 'Ajouté à la note :', 'Aggiunto alla nota:', 'Adicionado à nota:', 'Додано до нотатки:'],
  Writing: ['Pisanie', 'Schreiben', 'Escritura', 'Écriture', 'Scrittura', 'Escrita', 'Написання'],
  'at the start of a line makes a task; click it when done': ['na początku linii tworzy zadanie; kliknij, gdy zrobione', 'am Zeilenanfang wird eine Aufgabe; klicken, wenn erledigt', 'al inicio de una línea crea una tarea; haz clic cuando esté hecha', 'en début de ligne crée une tâche ; cliquez quand elle est faite', 'a inizio riga crea un’attività; clicca quando è fatta', 'no início da linha cria uma tarefa; clique quando estiver feita', 'на початку рядка створює завдання; клацніть, коли виконано'],
  'at the start of a line makes a heading': ['na początku linii tworzy śródtytuł', 'am Zeilenanfang wird eine Überschrift', 'al inicio de una línea crea un encabezado', 'en début de ligne crée un intertitre', 'a inizio riga crea un titoletto', 'no início da linha cria um subtítulo', 'на початку рядка створює підзаголовок'],
  'makes the text between them bold': ['pogrubia tekst pomiędzy', 'macht den Text dazwischen fett', 'pone en negrita el texto entre ellos', 'met en gras le texte entre les deux', 'mette in grassetto il testo in mezzo', 'deixa em negrito o texto entre eles', 'робить текст між ними жирним'],
  'Right-click': ['Prawy przycisk', 'Rechtsklick', 'Clic derecho', 'Clic droit', 'Clic destro', 'Botão direito', 'Права кнопка'],
  'on selected text in the chat adds it to the open note': ['na zaznaczonym tekście w czacie dodaje go do otwartej notatki', 'auf markierten Text im Chat fügt ihn der offenen Notiz hinzu', 'sobre texto seleccionado en el chat lo añade a la nota abierta', 'sur un texte sélectionné dans le chat l’ajoute à la note ouverte', 'su un testo selezionato nella chat lo aggiunge alla nota aperta', 'em um texto selecionado no chat, adiciona-o à nota aberta', 'на виділеному тексті в чаті додає його до відкритої нотатки'],
  'Report a problem': ['Zgłoś błąd', 'Problem melden', 'Informar de un problema', 'Signaler un problème', 'Segnala un problema', 'Relatar um problema', 'Повідомити про проблему'],
  'Copied. Paste it into your report and write what happened.': ['Skopiowano. Wklej to do zgłoszenia i napisz, co się stało.', 'Kopiert. Füge es in deine Meldung ein und schreib, was passiert ist.', 'Copiado. Pégalo en tu informe y escribe qué ha pasado.', 'Copié. Collez-le dans votre signalement et écrivez ce qui s’est passé.', 'Copiato. Incollalo nella segnalazione e scrivi che cosa è successo.', 'Copiado. Cole no seu relato e escreva o que aconteceu.', 'Скопійовано. Вставте це у своє повідомлення й напишіть, що сталося.'],
  'Unknown language. Check the spelling.': ['Nie znam tego języka. Sprawdź pisownię.', 'Unbekannte Sprache. Prüfe die Schreibweise.', 'Idioma desconocido. Comprueba la ortografía.', 'Langue inconnue. Vérifiez l’orthographe.', 'Lingua sconosciuta. Controlla l’ortografia.', 'Idioma desconhecido. Verifique a ortografia.', 'Невідома мова. Перевірте написання.'],
  Sync: ['Synchronizacja', 'Synchronisierung', 'Sincronización', 'Synchronisation', 'Sincronizzazione', 'Sincronização', 'Синхронізація'],
  'Global notes are kept as text files in this folder. Your cloud app (OneDrive, Dropbox...) takes them to your other computers.': ['Globalne notatki są zapisywane jako pliki tekstowe w tym folderze. Twoja chmura (OneDrive, Dropbox...) przenosi je na inne komputery.', 'Globale Notizen liegen als Textdateien in diesem Ordner. Deine Cloud-App (OneDrive, Dropbox...) bringt sie auf deine anderen Computer.', 'Las notas globales se guardan como archivos de texto en esta carpeta. Tu nube (OneDrive, Dropbox...) las lleva a tus otros ordenadores.', 'Les notes globales sont gardées en fichiers texte dans ce dossier. Votre cloud (OneDrive, Dropbox...) les copie sur vos autres ordinateurs.', 'Le note globali sono salvate come file di testo in questa cartella. Il tuo cloud (OneDrive, Dropbox...) le porta sugli altri computer.', 'As notas globais ficam como arquivos de texto nesta pasta. Sua nuvem (OneDrive, Dropbox...) as leva aos seus outros computadores.', 'Глобальні нотатки зберігаються як текстові файли в цій папці. Ваша хмара (OneDrive, Dropbox...) переносить їх на інші комп’ютери.'],
  'Or the path of another folder': ['Albo ścieżka innego folderu', 'Oder der Pfad eines anderen Ordners', 'O la ruta de otra carpeta', 'Ou le chemin d’un autre dossier', 'Oppure il percorso di un’altra cartella', 'Ou o caminho de outra pasta', 'Або шлях до іншої папки'],
  'turn on': ['włącz', 'einschalten', 'activar', 'activer', 'attiva', 'ativar', 'увімкнути'],
  'Turn off': ['Wyłącz', 'Ausschalten', 'Desactivar', 'Désactiver', 'Disattiva', 'Desativar', 'Вимкнути'],
  'Type the full path of a folder on this computer.': ['Wpisz pełną ścieżkę folderu na tym komputerze.', 'Gib den vollständigen Pfad eines Ordners auf diesem Computer ein.', 'Escribe la ruta completa de una carpeta de este ordenador.', 'Saisissez le chemin complet d’un dossier de cet ordinateur.', 'Scrivi il percorso completo di una cartella di questo computer.', 'Digite o caminho completo de uma pasta deste computador.', 'Введіть повний шлях до папки на цьому комп’ютері.'],
  'This folder does not exist.': ['Ten folder nie istnieje.', 'Diesen Ordner gibt es nicht.', 'Esta carpeta no existe.', 'Ce dossier n’existe pas.', 'Questa cartella non esiste.', 'Esta pasta não existe.', 'Такої папки немає.'],
  'Syncing is on.': ['Synchronizacja włączona.', 'Synchronisierung eingeschaltet.', 'Sincronización activada.', 'Synchronisation activée.', 'Sincronizzazione attivata.', 'Sincronização ativada.', 'Синхронізацію увімкнено.'],
  'Syncing is off. The files stay in the folder.': ['Synchronizacja wyłączona. Pliki zostają w folderze.', 'Synchronisierung ausgeschaltet. Die Dateien bleiben im Ordner.', 'Sincronización desactivada. Los archivos se quedan en la carpeta.', 'Synchronisation désactivée. Les fichiers restent dans le dossier.', 'Sincronizzazione disattivata. I file restano nella cartella.', 'Sincronização desativada. Os arquivos ficam na pasta.', 'Синхронізацію вимкнено. Файли залишаються в папці.'],
  'Last synced:': ['Ostatnio zsynchronizowano:', 'Zuletzt synchronisiert:', 'Última sincronización:', 'Dernière synchronisation :', 'Ultima sincronizzazione:', 'Última sincronização:', 'Остання синхронізація:'],
  'Could not sync. Is the folder still there?': ['Nie udało się zsynchronizować. Czy folder nadal istnieje?', 'Synchronisieren fehlgeschlagen. Gibt es den Ordner noch?', 'No se pudo sincronizar. ¿Sigue existiendo la carpeta?', 'Synchronisation impossible. Le dossier existe-t-il encore ?', 'Sincronizzazione non riuscita. La cartella esiste ancora?', 'Não foi possível sincronizar. A pasta ainda existe?', 'Не вдалося синхронізувати. Чи папка ще існує?'],
  'Changed in two places: both versions are kept.': ['Zmieniono w dwóch miejscach: zostają obie wersje.', 'An zwei Stellen geändert: Beide Fassungen bleiben.', 'Cambiada en dos sitios: se guardan ambas versiones.', 'Modifiée à deux endroits : les deux versions sont gardées.', 'Modificata in due posti: restano entrambe le versioni.', 'Alterada em dois lugares: as duas versões ficam.', 'Змінено у двох місцях: збережено обидві версії.'],
  'Copy report': ['Kopiuj opis', 'Bericht kopieren', 'Copiar informe', 'Copier le rapport', 'Copia rapporto', 'Copiar relatório', 'Копіювати звіт'],
})
export type Key = keyof typeof TEXTS
export type Texts = Partial<Record<Key, string>>

export const NAMES: readonly (readonly [code: string, name: string])[] = [
  ['en', 'English'],
  ['de', 'Deutsch'],
  ['es', 'Español'],
  ['fr', 'Français'],
  ['it', 'Italiano'],
  ['pl', 'Polski'],
  ['pt', 'Português'],
  ['uk', 'Українська'],
]
const keys = Object.keys(TEXTS) as Key[]
const isBuiltIn = (lang: string) => NAMES.some(([code]) => code === lang)
const nameOf = (lang: string, reader: string) => new Intl.DisplayNames([reader], { type: 'language' }).of(lang)

// The system's language: the app doesn't tell its own.
const SYSTEM = Intl.DateTimeFormat().resolvedOptions().locale
const code = (locale: string) => locale.split(/[-_]/)[0]!.toLowerCase()

/** The system's language by its own name, unless it is built in. */
export const foreign = (locale = SYSTEM) => {
  const lang = code(locale)
  return isBuiltIn(lang) ? undefined : (nameOf(lang, lang) ?? lang)
}

/** Whether its letters are put together in a window of the system's own. */
export const isComposed = (locale = SYSTEM) => ['zh', 'ja', 'ko'].includes(code(locale))

/** The code of a built-in language a person typed the name of, in it, in English or in their own. */
export const builtIn = (typed: string, locale = SYSTEM) =>
  NAMES.find(([lang]) => [lang, ...[lang, 'en', code(locale)].map(reader => nameOf(lang, reader)?.toLowerCase())].includes(typed))?.[0]

const LETTERS = [...'abcdefghijklmnopqrstuvwxyz']
const PAIRS = LETTERS.flatMap(a => LETTERS.map(b => a + b))
const NO_LANGUAGE = ['mis', 'mul', 'und', 'zxx']

/**
 * The language a person typed the name of, from the system's own list: what goes
 * to the model is the list's English name, never what was typed.
 */
export const languageOf = (typed: string, locale = SYSTEM): { lang: string; english: string } | undefined => {
  const wanted = typed.normalize('NFC').trim().toLowerCase()
  const english = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' })
  for (const lang of [...PAIRS, ...PAIRS.flatMap(pair => LETTERS.map(c => pair + c))]) {
    const name = english.of(lang)
    if (!name || NO_LANGUAGE.includes(lang)) continue
    const own = (nameOf(lang, lang) ?? name).normalize('NFC').toLowerCase()
    if ([lang, own, name.toLowerCase(), nameOf(lang, code(locale))?.toLowerCase()].includes(wanted)) return { lang: own, english: name }
  }
  return undefined
}

let now: { lang: string; made: Texts } = { lang: 'en', made: {} }
/** From here on `t` answers in `lang`; with none picked, in the system's or English. */
export const speak = (lang: string | undefined, made: Texts) => {
  now = { lang: lang ?? (isBuiltIn(code(SYSTEM)) ? code(SYSTEM) : 'en'), made }
}
speak(undefined, {})

export const spoken = () => now.lang
export const t = (key: Key): string => {
  if (now.lang === 'en') return key
  const column = (COLUMNS as readonly string[]).indexOf(now.lang)
  return column < 0 ? (now.made[key] ?? key) : TEXTS[key][column]!
}
/** For the help's left column, where most are names of keys. */
export const named = (what: string) => (what in TEXTS ? t(what as Key) : what)

// The first note's text before anyone wrote in it, in any language it may be in.
export const first = () => `${t('First note')}\n`
export const isUntouched = (text: string) =>
  !text.trim() || [first(), ...['First note', ...TEXTS['First note']].map(line => `${line}\n`)].includes(text)

/** Without the name of the person whose folder a path is in. */
export const homeless = (what: string) => what.replace(/(?:[A-Za-z]:)?[\\/]+(?:Users|home)[\\/]+[^\\/:"'\n]+/gi, '~')

/** The request for a translation, the texts numbered: only these leave the pane, and the name `languageOf` gave. */
export const request = (english: string) =>
  `Translate the texts of a small note-taking pane from English into ${english}.
Keep them as short as the originals (they are buttons, labels and hints), keep the punctuation, keep "Claude" and "Nederlands" as they are.
Answer with one JSON object only: the same keys, the translations as values.

${JSON.stringify(Object.fromEntries(keys.map((k, i) => [i, k])))}`

// Line breaks and other control characters, and those that turn the writing's
// direction. The joiners stay: Persian and Hindi are written with them.
const UNSEEN = /[\p{Cc}\u2028-\u202e\u2066-\u2069]+/gu

/** The answer's texts, or null if it is no translation; a few missing stay in English. */
export const parse = (answer: string): Texts | null => {
  try {
    const got = JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1)) as Record<string, unknown>
    const made: Texts = {}
    for (const [i, k] of keys.entries()) {
      const text = got[i]
      if (typeof text !== 'string') continue
      const clean = text.replace(UNSEEN, ' ').replace(/ +/g, ' ').trim()
      // A label many times its English is no translation of it.
      if (clean && clean.length <= 20 + 3 * k.length) made[k] = clean
    }
    return Object.keys(made).length > keys.length * 0.8 ? made : null
  } catch {
    return null
  }
}
