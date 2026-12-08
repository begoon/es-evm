* Invoice: read item cards, compute amounts in packed decimal and print
* them with a grand total (chapter 5). Card layout:
*   columns  1-20  item name
*   columns 21-25  quantity, 5 digits
*   columns 27-34  price in kopecks, 8 digits
INVOICE  START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
         OPEN  (CARDS,(INPUT),PRINT,(OUTPUT))
         PUT   PRINT,HEADER
         ZAP   TOTAL,=P'0'
READ     GET   CARDS,CARD
         PACK  QTY,CQTY           zoned digits to packed
         PACK  PRICE,CPRICE
         ZAP   AMOUNT,PRICE
         MP    AMOUNT,QTY         amount = price * quantity
         AP    TOTAL,AMOUNT
         MVC   PNAME,CNAME
         MVC   PQTY,PATQTY
         ED    PQTY,QTY
         MVC   PPRICE,PATPRICE
         ED    PPRICE,PRICE
         MVC   PAMOUNT,PATSUM
         ED    PAMOUNT,AMOUNT+2   last 11 digits
         PUT   PRINT,LINE
         B     READ
EOF      MVC   LINE,BLANKS
         MVC   PNAME(5),=C'ИТОГО'
         MVC   PAMOUNT,PATSUM
         ED    PAMOUNT,TOTAL+2
         PUT   PRINT,LINE
         CLOSE (CARDS,,PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
CARDS    DCB   DDNAME=SYSIN,MACRF=(GM),RECFM=FB,LRECL=80,EODAD=EOF
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
TOTAL    DS    PL8
AMOUNT   DS    PL8
PRICE    DS    PL5
QTY      DS    PL3
CARD     DS    0CL80
CNAME    DS    CL20
CQTY     DS    CL5
         DS    CL1
CPRICE   DS    CL8
         DS    CL46
HEADER   DC    CL20'НАИМЕНОВАНИЕ',CL6'КОЛ-ВО',CL13'         ЦЕНА'
         DC    CL15'          СУММА',CL26' '
LINE     DS    0CL80
PNAME    DC    CL20' '
PQTY     DS    CL6
PPRICE   DS    CL13
PAMOUNT  DS    CL15
         DC    CL26' '
BLANKS   DC    CL80' '
* Edit patterns: X'20' selects a digit, X'21' also starts significance,
* message characters print only after significance (space, comma).
PATQTY   DC    X'402020202120'
PATPRICE DC    X'402040202020402021206B2020'
PATSUM   DC    X'4020202040202020402021206B2020'
         END   INVOICE
