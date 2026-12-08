* Print "Hello, EC!" through the output spool (book, figure 11.4).
HELLO    START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         LA    11,SAVEAREA
         ST    13,4(11)
         ST    11,8(13)
         LR    13,11
         OPEN  (OUTDCB,(OUTPUT))
         PUT   OUTDCB,LINE
         CLOSE (OUTDCB)
         L     13,4(13)
         LM    14,12,12(13)
         SR    15,15
         BR    14
OUTDCB   DCB   DSORG=PS,MACRF=(PM),RECFM=FB,LRECL=128,                 X
               BLKSIZE=128,DDNAME=OUT
LINE     DC    CL128'Hello, EC!'
SAVEAREA DS    18F
         END   HELLO
