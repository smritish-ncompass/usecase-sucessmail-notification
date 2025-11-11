import { Exclude, Transform } from "class-transformer"
import { IsEnum } from "class-validator"
import { Entity, Column, PrimaryColumn, OneToOne, PrimaryGeneratedColumn, JoinColumn, ManyToOne } from "typeorm"

@Entity()
export class UserPassword {
    @PrimaryGeneratedColumn("uuid")
    id: number

    @Column()
    pass: string
}

@Entity()
export class UserRole {
    @PrimaryGeneratedColumn('uuid')
    id: string

    @Column()
    @IsEnum(["owner", "financer", "manager", "client"])
    role: "owner" | "financer" | "manager" | "client"
}


@Entity()
export class User {

    @PrimaryGeneratedColumn("uuid")
    id: string

    @Column()
    name: string

    @Column()
    email: string

    @Exclude()
    @OneToOne(() => UserPassword)
    @JoinColumn()
    @Transform(({ value }) => value.pass)
    password: UserPassword

    @JoinColumn()
    @ManyToOne(() => UserRole)
    @Transform(({ value }) => value.role)
    role: UserRole

    @Column({ nullable: true })
    @Exclude()
    refreshToken: string

    @Column()
    createdAt: string
}

@Entity()
export class Audit {

    @PrimaryGeneratedColumn("uuid")
    id: string

    @JoinColumn()
    @ManyToOne(() => User)
    user: User

    @Column()
    changelog: string

    @Column()
    createdAt: string
}



