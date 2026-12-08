* Read text cards, print each in capitals and count its words
* (chapter 7). TR converts Latin and Cyrillic lower case through a
* 256-byte ДКОИ table built at run time; TRT, run by EX with the
* remaining length, finds where each word starts and ends.
UPPER    START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
* Build the table: every code maps to itself, then patch lower case.
         SR    2,2
INIT     STC   2,TABLE(2)
         LA    2,1(,2)
         CH    2,=H'256'
         BL    INIT
         MVC   TABLE+X'81'(9),=C'ABCDEFGHI'
         MVC   TABLE+X'91'(9),=C'JKLMNOPQR'
         MVC   TABLE+X'A2'(8),=C'STUVWXYZ'
         MVC   TABLE+X'76'(3),=C'ЮАБ'
         MVC   TABLE+X'80'(1),=C'Ц'
         MVC   TABLE+X'8A'(6),=C'ДЕФГХИ'
         MVC   TABLE+X'90'(1),=C'Й'
         MVC   TABLE+X'9A'(6),=C'КЛМНОП'
         MVC   TABLE+X'A0'(1),=C'Я'
         MVC   TABLE+X'AA'(6),=C'РСТУЖВ'
         MVC   TABLE+X'B0'(7),=C'ЬЫЗШЭЩЧ'
         OPEN  (CARDS,(INPUT),PRINT,(OUTPUT))
READ     GET   CARDS,CARD
         TR    CARD,TABLE
         PUT   PRINT,CARD
* Count words: R3 scans the card, R5 is its end, R6 counts.
         LA    3,CARD
         LA    5,CARD+L'CARD
         SR    6,6
SCAN     LR    4,5
         SR    4,3                bytes left
         BNP   COUNTED
         BCTR  4,0                length code for EX
         EX    4,FINDWORD
         BZ    COUNTED            only blanks remain
         LA    6,1(,6)            a word starts at R1
         LR    3,1
         LR    4,5
         SR    4,3
         BCTR  4,0
         EX    4,FINDEND
         BZ    COUNTED            the word runs to the end
         LR    3,1
         B     SCAN
COUNTED  CVD   6,DWORD
         MVC   COUNT,PATTERN
         ED    COUNT,DWORD+6
         PUT   PRINT,REPORT
         B     READ
EOF      CLOSE (CARDS,,PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
FINDWORD TRT   0(0,3),NONBLANK    executed with the length in R4
FINDEND  TRT   0(0,3),BLANK
CARDS    DCB   DDNAME=SYSIN,MACRF=(GM),RECFM=FB,LRECL=80,EODAD=EOF
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
DWORD    DS    D
CARD     DS    CL80
REPORT   DS    0CL80
         DC    C'  СЛОВ:'
COUNT    DS    CL4
         DC    CL69' '
PATTERN  DC    X'40202120'
NONBLANK DC    256X'01'           stop on anything but a blank
         ORG   NONBLANK+C' '
         DC    X'00'
         ORG
BLANK    DC    256X'00'           stop on a blank
         ORG   BLANK+C' '
         DC    X'01'
         ORG
TABLE    DS    CL256
         END   UPPER
