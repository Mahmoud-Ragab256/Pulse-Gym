import 'reflect-metadata'
import {Module} from '@nestjs/common'
import {NestFactory} from '@nestjs/core'
import {DocumentBuilder,SwaggerModule} from '@nestjs/swagger'
import cookieParser from 'cookie-parser'
import {rateLimit} from 'express-rate-limit'
import {Auth} from './auth'
import {Gym} from './gym'
@Module({controllers:[Auth]}) class AuthModule{}
@Module({controllers:[Gym]}) class GymModule{}
@Module({imports:[AuthModule,GymModule]}) class Application{}
async function main(){const app=await NestFactory.create(Application);app.setGlobalPrefix('api');app.use(cookieParser());app.use('/api/auth',rateLimit({windowMs:60000,limit:60}));app.use('/api/staff',rateLimit({windowMs:60000,limit:180}));app.use((req,res,next)=>{res.set('Cache-Control','no-store');if(req.method==='POST'&&(req.headers.origin&&req.headers.origin!==process.env.WEB_ORIGIN||!req.is('application/json')))return res.status(403).json({message:'طلب غير مسموح'});next()});SwaggerModule.setup('api/docs',app,SwaggerModule.createDocument(app,new DocumentBuilder().setTitle('PULSE GYM').setVersion('1').build()));await app.listen(4101,'127.0.0.1')}main()
