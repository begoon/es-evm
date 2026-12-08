* Square roots by Newton's method in long floating point (chapter 6):
* x(k+1) = (x(k) + a / x(k)) / 2, stopping when x no longer changes.
* Integers become floating point by planting them in an unnormalized
* number with characteristic X'4E' and normalizing; the root goes back
* to an integer the same way, after scaling by 10**6.
SQRT     START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
         OPEN  (PRINT,(OUTPUT))
         LA    6,4                BXLE increment
         LA    7,VALUES+4*(COUNT-1)  BXLE limit
         LA    5,VALUES
NEXT     L     2,0(,5)            a as an integer
         ST    2,FLOAT+4
         LD    0,FLOAT            X'4E000000 aaaaaaaa'
         AD    0,ZERO             normalize: F0 = a
         LDR   2,0                x = a
         LA    3,64               at most 64 iterations
ITERATE  LDR   4,0
         DDR   4,2                a / x
         ADR   4,2                x + a / x
         HDR   4,4                (x + a / x) / 2
         CDR   4,2
         LDR   2,4                LDR keeps the condition code
         BE    DONE
         BCT   3,ITERATE
DONE     MD    2,MILLION          x * 10**6
         AW    2,FLOAT0           unnormalize: integer in the low word
         STD   2,FLOAT
         L     3,FLOAT+4
         CVD   2,DWORD
         MVC   OUTA,PATA
         ED    OUTA,DWORD+5
         CVD   3,DWORD
         MVC   OUTX,PATX
         ED    OUTX,DWORD+3       last 9 digits
         PUT   PRINT,LINE
         BXLE  5,6,NEXT
         CLOSE (PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
VALUES   DC    F'2,3,10,144,1000,12345'
COUNT    EQU   (*-VALUES)/4
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
         DS    0D                 long operands: doubleword boundary
FLOAT0   DC    X'4E00000000000000'
FLOAT    DC    X'4E00000000000000'
ZERO     DC    D'0'
MILLION  DC    D'1E6'
DWORD    DS    D
LINE     DS    0CL80
         DC    C'SQRT('
OUTA     DS    CL6
         DC    C') ='
OUTX     DS    CL11
         DC    CL55' '
PATA     DC    X'402020202120'
PATX     DC    X'402021204B202020202020'
         END   SQRT
