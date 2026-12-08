* Print a table of n! for n = 1 to 12 (13! does not fit in a word).
* Fixed-point multiply builds the product; CVD and ED format it.
FACT     START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4          chain the save areas
         LA    13,SAVE
         OPEN  (PRINT,(OUTPUT))
         LA    2,1                n
         LA    5,1                n! in the odd register of 4-5
LOOP     MR    4,2                R4:R5 = (n-1)! * n
         CVD   2,DWORD
         MVC   OUTN,PATN
         ED    OUTN,DWORD+6       last 2 bytes: 3 digits of n
         CVD   5,DWORD
         MVC   OUTV,PATV
         ED    OUTV,DWORD         all 15 digits of n!
         PUT   PRINT,LINE
         LA    2,1(,2)
         C     2,=F'12'
         BNH   LOOP
         CLOSE (PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
DWORD    DS    D
LINE     DS    0CL80
OUTN     DS    CL4
         DC    C'! ='
OUTV     DS    CL16
         DC    CL57' '
PATN     DC    X'40202120'
PATV     DC    X'40',13X'20',X'2120'
         END   FACT
