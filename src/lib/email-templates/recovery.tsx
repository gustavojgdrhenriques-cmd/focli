import { main, container, h1, text, button, footer, darkModeCss } from './styles'
import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from '@react-email/components'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>Crie uma nova senha no {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={h1}>focli.</Text>
        <Heading style={h1}>Uma nova senha para você</Heading>
        <Text style={text}>
          Recebemos um pedido para redefinir sua senha no {siteName}.
          Escolha uma nova senha pelo botão abaixo.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Criar nova senha
        </Button>
        <Text style={footer}>
          Se você não pediu uma nova senha, ignore este e-mail.
          Sua senha não será alterada.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

