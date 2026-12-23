.class public final Lbr/com/mundodaimpressora/osloja4/PdfShare;
.super Ljava/lang/Object;
.source "PdfShare.java"


# static fields
.field private static final MAX_BYTES:I = 0xf00000

.field private static final WHATSAPP_PACKAGES:[Ljava/lang/String;

.field private static final WHATSAPP_REQUIRED:Ljava/lang/String; = "Instale ou habilite o WhatsApp ou WhatsApp Business e tente novamente."


# direct methods
.method static constructor <clinit>()V
    .locals 2

    .line 17
    const-string v0, "com.whatsapp"

    const-string v1, "com.whatsapp.w4b"

    filled-new-array {v0, v1}, [Ljava/lang/String;

    move-result-object v0

    sput-object v0, Lbr/com/mundodaimpressora/osloja4/PdfShare;->WHATSAPP_PACKAGES:[Ljava/lang/String;

    return-void
.end method

.method public constructor <init>()V
    .locals 0

    .line 15
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method

.method private static canShare(Landroid/app/Activity;)Z
    .locals 6

    .line 56
    new-instance v0, Landroid/content/Intent;

    const-string v1, "android.intent.action.SEND"

    invoke-direct {v0, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    const-string v1, "application/pdf"

    invoke-virtual {v0, v1}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;

    move-result-object v0

    .line 57
    sget-object v1, Lbr/com/mundodaimpressora/osloja4/PdfShare;->WHATSAPP_PACKAGES:[Ljava/lang/String;

    array-length v2, v1

    const/4 v3, 0x0

    move v4, v3

    :goto_0
    if-ge v4, v2, :cond_1

    aget-object v5, v1, v4

    .line 58
    invoke-virtual {v0, v5}, Landroid/content/Intent;->setPackage(Ljava/lang/String;)Landroid/content/Intent;

    .line 59
    invoke-virtual {p0}, Landroid/app/Activity;->getPackageManager()Landroid/content/pm/PackageManager;

    move-result-object v5

    invoke-virtual {v0, v5}, Landroid/content/Intent;->resolveActivity(Landroid/content/pm/PackageManager;)Landroid/content/ComponentName;

    move-result-object v5

    if-eqz v5, :cond_0

    const/4 p0, 0x1

    return p0

    .line 57
    :cond_0
    add-int/lit8 v4, v4, 0x1

    goto :goto_0

    .line 61
    :cond_1
    return v3
.end method

.method private static cleanExpired(Ljava/io/File;)Z
    .locals 10

    .line 70
    invoke-virtual {p0}, Ljava/io/File;->listFiles()[Ljava/io/File;

    move-result-object v0

    .line 71
    const/4 v1, 0x1

    if-nez v0, :cond_0

    invoke-virtual {p0}, Ljava/io/File;->exists()Z

    move-result p0

    xor-int/2addr p0, v1

    return p0

    .line 72
    :cond_0
    nop

    .line 73
    array-length p0, v0

    const/4 v2, 0x0

    move v3, v2

    move v4, v3

    :goto_0
    if-ge v3, p0, :cond_3

    aget-object v5, v0, v3

    .line 74
    invoke-static {}, Ljava/lang/System;->currentTimeMillis()J

    move-result-wide v6

    invoke-virtual {v5}, Ljava/io/File;->lastModified()J

    move-result-wide v8

    sub-long/2addr v6, v8

    const-wide/32 v8, 0x36ee80

    cmp-long v6, v6, v8

    if-gez v6, :cond_1

    .line 75
    add-int/lit8 v4, v4, 0x1

    .line 76
    goto :goto_2

    .line 78
    :cond_1
    invoke-virtual {v5}, Ljava/io/File;->listFiles()[Ljava/io/File;

    move-result-object v6

    .line 79
    if-eqz v6, :cond_2

    .line 80
    array-length v7, v6

    move v8, v2

    :goto_1
    if-ge v8, v7, :cond_2

    aget-object v9, v6, v8

    invoke-virtual {v9}, Ljava/io/File;->delete()Z

    add-int/lit8 v8, v8, 0x1

    goto :goto_1

    .line 82
    :cond_2
    invoke-virtual {v5}, Ljava/io/File;->delete()Z

    .line 73
    :goto_2
    add-int/lit8 v3, v3, 0x1

    goto :goto_0

    .line 84
    :cond_3
    const/16 p0, 0x100

    if-ge v4, p0, :cond_4

    goto :goto_3

    :cond_4
    move v1, v2

    :goto_3
    return v1
.end method

.method static synthetic lambda$share$0(Landroid/app/Activity;Landroid/net/Uri;Ljava/lang/String;)V
    .locals 0

    .line 51
    invoke-static {p0, p1, p2}, Lbr/com/mundodaimpressora/osloja4/PdfShare;->openShare(Landroid/app/Activity;Landroid/net/Uri;Ljava/lang/String;)V

    return-void
.end method

.method static synthetic lambda$showWhatsAppRequired$1(Landroid/app/Activity;)V
    .locals 2

    .line 66
    const-string v0, "Instale ou habilite o WhatsApp ou WhatsApp Business e tente novamente."

    const/4 v1, 0x1

    invoke-static {p0, v0, v1}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;

    move-result-object p0

    invoke-virtual {p0}, Landroid/widget/Toast;->show()V

    return-void
.end method

.method private static openShare(Landroid/app/Activity;Landroid/net/Uri;Ljava/lang/String;)V
    .locals 4

    .line 88
    new-instance v0, Landroid/content/Intent;

    const-string v1, "android.intent.action.SEND"

    invoke-direct {v0, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V

    .line 89
    const-string v1, "application/pdf"

    invoke-virtual {v0, v1}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;

    move-result-object v0

    .line 90
    const-string v1, "android.intent.extra.STREAM"

    invoke-virtual {v0, v1, p1}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Landroid/os/Parcelable;)Landroid/content/Intent;

    move-result-object v0

    .line 91
    const/4 v1, 0x1

    invoke-virtual {v0, v1}, Landroid/content/Intent;->addFlags(I)Landroid/content/Intent;

    move-result-object v0

    .line 92
    invoke-virtual {p0}, Landroid/app/Activity;->getContentResolver()Landroid/content/ContentResolver;

    move-result-object v1

    invoke-static {v1, p2, p1}, Landroid/content/ClipData;->newUri(Landroid/content/ContentResolver;Ljava/lang/CharSequence;Landroid/net/Uri;)Landroid/content/ClipData;

    move-result-object p1

    invoke-virtual {v0, p1}, Landroid/content/Intent;->setClipData(Landroid/content/ClipData;)V

    :try_chooser
    const-string v1, "Compartilhar PDF"
    invoke-static {v0, v1}, Landroid/content/Intent;->createChooser(Landroid/content/Intent;Ljava/lang/CharSequence;)Landroid/content/Intent;
    move-result-object v0
    const/4 v1, 0x1
    invoke-virtual {v0, v1}, Landroid/content/Intent;->addFlags(I)Landroid/content/Intent;
    invoke-virtual {p0, v0}, Landroid/app/Activity;->startActivity(Landroid/content/Intent;)V
    :end_chooser
    .catch Ljava/lang/RuntimeException; {:try_chooser .. :end_chooser} :error_chooser
    return-void
    :error_chooser
    move-exception v1
    const-string v1, "Não foi possível abrir o compartilhamento. Use Salvar PDF e anexe o arquivo."
    const/4 v2, 0x1
    invoke-static {p0, v1, v2}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;
    move-result-object v1
    invoke-virtual {v1}, Landroid/widget/Toast;->show()V
    return-void
.end method

.method public static declared-synchronized share(Landroid/app/Activity;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Z
    .locals 7


    const-class p3, Lbr/com/mundodaimpressora/osloja4/PdfShare;

    monitor-enter p3

    .line 22
    :try_start_0
    const/4 v1, 0x0
    :try_end_0
    .catchall {:try_start_0 .. :try_end_0} :catchall_2
    :cond_0
    if-eqz p1, :cond_7

    :try_start_1
    invoke-virtual {p1}, Ljava/lang/String;->length()I

    move-result v0
    :try_end_1
    .catchall {:try_start_1 .. :try_end_1} :catchall_2

    const/high16 v2, 0x1400000

    if-le v0, v2, :cond_1

    goto/16 :goto_3

    .line 29
    :cond_1
    :try_start_2
    invoke-static {p1, v1}, Landroid/util/Base64;->decode(Ljava/lang/String;I)[B

    move-result-object p1
    :try_end_2
    .catch Ljava/lang/IllegalArgumentException; {:try_start_2 .. :try_end_2} :catch_1
    .catchall {:try_start_2 .. :try_end_2} :catchall_2

    .line 32
    nop

    .line 33
    :try_start_3
    array-length v0, p1

    const/4 v2, 0x5

    if-lt v0, v2, :cond_6

    array-length v0, p1

    const/high16 v2, 0xf00000

    if-gt v0, v2, :cond_6

    aget-byte v0, p1, v1

    const/16 v2, 0x25

    if-ne v0, v2, :cond_6

    const/4 v0, 0x1

    aget-byte v2, p1, v0

    const/16 v3, 0x50

    if-ne v2, v3, :cond_6

    const/4 v2, 0x2

    aget-byte v2, p1, v2

    const/16 v3, 0x44

    if-ne v2, v3, :cond_6

    const/4 v2, 0x3

    aget-byte v2, p1, v2

    const/16 v3, 0x46

    if-ne v2, v3, :cond_6

    const/4 v2, 0x4

    aget-byte v2, p1, v2

    const/16 v3, 0x2d

    if-eq v2, v3, :cond_2

    goto :goto_2

    .line 35
    :cond_2
    invoke-static {p2}, Lbr/com/mundodaimpressora/osloja4/PdfShareProvider;->validName(Ljava/lang/String;)Z

    move-result v2

    if-eqz v2, :cond_3

    goto :goto_0

    :cond_3
    const-string p2, "Ordem de servico.pdf"

    .line 36
    :goto_0
    invoke-static {p0}, Lbr/com/mundodaimpressora/osloja4/PdfShareProvider;->shareDir(Landroid/content/Context;)Ljava/io/File;

    move-result-object v2

    .line 37
    invoke-static {v2}, Lbr/com/mundodaimpressora/osloja4/PdfShare;->cleanExpired(Ljava/io/File;)Z

    move-result v3
    :try_end_3
    .catchall {:try_start_3 .. :try_end_3} :catchall_2

    if-nez v3, :cond_4

    monitor-exit p3

    return v1

    .line 38
    :cond_4
    :try_start_4
    invoke-static {}, Ljava/util/UUID;->randomUUID()Ljava/util/UUID;

    move-result-object v3

    invoke-virtual {v3}, Ljava/util/UUID;->toString()Ljava/lang/String;

    move-result-object v3

    .line 39
    new-instance v4, Ljava/io/File;

    invoke-direct {v4, v2, v3}, Ljava/io/File;-><init>(Ljava/io/File;Ljava/lang/String;)V

    .line 40
    invoke-virtual {v4}, Ljava/io/File;->mkdirs()Z

    move-result v2
    :try_end_4
    .catchall {:try_start_4 .. :try_end_4} :catchall_2

    if-nez v2, :cond_5

    monitor-exit p3

    return v1

    .line 41
    :cond_5
    :try_start_5
    new-instance v2, Ljava/io/File;

    invoke-direct {v2, v4, p2}, Ljava/io/File;-><init>(Ljava/io/File;Ljava/lang/String;)V
    :try_end_5
    .catchall {:try_start_5 .. :try_end_5} :catchall_2

    .line 42
    :try_start_6
    new-instance v5, Ljava/io/FileOutputStream;

    invoke-direct {v5, v2}, Ljava/io/FileOutputStream;-><init>(Ljava/io/File;)V
    :try_end_6
    .catch Ljava/io/IOException; {:try_start_6 .. :try_end_6} :catch_0
    .catchall {:try_start_6 .. :try_end_6} :catchall_2

    .line 43
    :try_start_7
    invoke-virtual {v5, p1}, Ljava/io/FileOutputStream;->write([B)V
    :try_end_7
    .catchall {:try_start_7 .. :try_end_7} :catchall_0

    .line 44
    :try_start_8
    invoke-virtual {v5}, Ljava/io/FileOutputStream;->close()V
    :try_end_8
    .catch Ljava/io/IOException; {:try_start_8 .. :try_end_8} :catch_0
    .catchall {:try_start_8 .. :try_end_8} :catchall_2

    .line 48
    nop

    .line 49
    :try_start_9
    new-instance p1, Landroid/net/Uri$Builder;

    invoke-direct {p1}, Landroid/net/Uri$Builder;-><init>()V

    const-string v1, "content"

    invoke-virtual {p1, v1}, Landroid/net/Uri$Builder;->scheme(Ljava/lang/String;)Landroid/net/Uri$Builder;

    move-result-object p1

    const-string v1, "br.com.mundodaimpressora.osloja4.pdfshare"

    invoke-virtual {p1, v1}, Landroid/net/Uri$Builder;->authority(Ljava/lang/String;)Landroid/net/Uri$Builder;

    move-result-object p1

    .line 50
    invoke-virtual {p1, v3}, Landroid/net/Uri$Builder;->appendPath(Ljava/lang/String;)Landroid/net/Uri$Builder;

    move-result-object p1

    invoke-virtual {p1, p2}, Landroid/net/Uri$Builder;->appendPath(Ljava/lang/String;)Landroid/net/Uri$Builder;

    move-result-object p1

    invoke-virtual {p1}, Landroid/net/Uri$Builder;->build()Landroid/net/Uri;

    move-result-object p1

    .line 51
    new-instance v1, Lbr/com/mundodaimpressora/osloja4/PdfShare$$ExternalSyntheticLambda0;

    invoke-direct {v1, p0, p1, p2}, Lbr/com/mundodaimpressora/osloja4/PdfShare$$ExternalSyntheticLambda0;-><init>(Landroid/app/Activity;Landroid/net/Uri;Ljava/lang/String;)V

    invoke-virtual {p0, v1}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V
    :try_end_9
    .catchall {:try_start_9 .. :try_end_9} :catchall_2

    .line 52
    monitor-exit p3

    return v0

    .line 42
    :catchall_0
    move-exception p0

    :try_start_a
    invoke-virtual {v5}, Ljava/io/FileOutputStream;->close()V
    :try_end_a
    .catchall {:try_start_a .. :try_end_a} :catchall_1

    goto :goto_1

    :catchall_1
    move-exception p1

    :try_start_b
    invoke-virtual {p0, p1}, Ljava/lang/Throwable;->addSuppressed(Ljava/lang/Throwable;)V

    :goto_1
    throw p0
    :try_end_b
    .catch Ljava/io/IOException; {:try_start_b .. :try_end_b} :catch_0
    .catchall {:try_start_b .. :try_end_b} :catchall_2

    .line 44
    :catch_0
    move-exception p0

    .line 45
    :try_start_c
    invoke-virtual {v2}, Ljava/io/File;->delete()Z

    .line 46
    invoke-virtual {v4}, Ljava/io/File;->delete()Z
    :try_end_c
    .catchall {:try_start_c .. :try_end_c} :catchall_2

    .line 47
    monitor-exit p3

    return v1

    .line 34
    :cond_6
    :goto_2
    monitor-exit p3

    return v1

    .line 30
    :catch_1
    move-exception p0

    .line 31
    monitor-exit p3

    return v1

    .line 26
    :cond_7
    :goto_3
    monitor-exit p3

    return v1

    .line 21
    :catchall_2
    move-exception p0

    monitor-exit p3

    throw p0
.end method

.method private static showWhatsAppRequired(Landroid/app/Activity;)V
    .locals 1

    .line 65
    new-instance v0, Lbr/com/mundodaimpressora/osloja4/PdfShare$$ExternalSyntheticLambda1;

    invoke-direct {v0, p0}, Lbr/com/mundodaimpressora/osloja4/PdfShare$$ExternalSyntheticLambda1;-><init>(Landroid/app/Activity;)V

    invoke-virtual {p0, v0}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    .line 67
    return-void
.end method
